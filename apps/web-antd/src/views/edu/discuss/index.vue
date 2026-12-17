<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PlanAPI } from '#/api/edu/plan';
import { TopicAPI } from '#/api/edu/topic';
import { TeachingAPI } from '#/api/teaching';

const isTeacher = ref(false);
const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<TopicAPI.Topic[]>([]);
const total = ref(0);
const onlyMine = ref(false);
const query = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);

onMounted(async () => {
  const teacherPage = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 }).catch(() => null);
  const teacherCourses = teacherPage?.rows || [];
  if (teacherCourses.length > 0) {
    isTeacher.value = true;
    courses.value = teacherCourses;
  } else {
    const plans = await PlanAPI.myPlans().catch(() => []);
    const map = new Map<string, any>();
    (plans || []).forEach((p: any) => {
      if (p.courseId && !map.has(String(p.courseId))) {
        map.set(String(p.courseId), { courseName: p.courseName || p.title, id: p.courseId });
      }
    });
    courses.value = [...map.values()];
  }
  courseId.value = courses.value[0] ? String(courses.value[0]!.id) : undefined;
  await load();
});

async function load() {
  loading.value = true;
  try {
    const res = onlyMine.value
      ? await TopicAPI.getMy({ ...query })
      : await TopicAPI.getList({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

// 发起议题
const open = ref(false);
const form = reactive<{ anonymous: boolean; content: string; title: string }>({
  anonymous: false,
  content: '',
  title: '',
});

async function submit() {
  await TopicAPI.add({
    anonymous: form.anonymous ? 1 : 0,
    content: form.content,
    courseId: courseId.value!,
    title: form.title,
  });
  open.value = false;
  form.title = '';
  form.content = '';
  await load();
}

// 回复
const replyOpen = ref(false);
const current = ref<TopicAPI.Topic>({ title: '' });
const replies = ref<TopicAPI.Reply[]>([]);
const replyText = ref('');
const replyLoading = ref(false);

async function openReplies(row: TopicAPI.Topic) {
  current.value = row;
  replies.value = (await TopicAPI.getReplies(row.id!)) || [];
  replyOpen.value = true;
}

async function sendReply() {
  if (!replyText.value.trim()) return;
  replyLoading.value = true;
  try {
    await TopicAPI.reply(current.value.id!, replyText.value);
    replyText.value = '';
    replies.value = (await TopicAPI.getReplies(current.value.id!)) || [];
    await load();
  } finally {
    replyLoading.value = false;
  }
}

async function doAdopt(r: TopicAPI.Reply) {
  await TopicAPI.adopt(r.id);
  replies.value = (await TopicAPI.getReplies(current.value.id!)) || [];
  await load();
}

async function doClose() {
  await TopicAPI.close(current.value.id!);
  replyOpen.value = false;
  await load();
}

const STATUS = { 0: '开放', 1: '已采纳', 2: '已关闭' } as Record<number, string>;
const STATUS_COLOR = { 0: 'processing', 1: 'success', 2: 'default' } as Record<number, string>;
const canModerate = computed(() => isTeacher.value);
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <a-select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.courseName || c.title, value: String(c.id) }))"
        @change="load"
      />
      <a-checkbox v-model:checked="onlyMine" @change="load">只看我的提问</a-checkbox>
      <a-button v-if="!isTeacher" type="primary" @click="open = true">发起提问</a-button>
    </div>

    <a-table
      :data-source="rows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="{
        current: query.pageNum,
        pageSize: query.pageSize,
        total,
        showSizeChanger: true,
      }"
      :columns="[
        { title: '议题 / 提问', key: 'title' },
        { title: '发起人', dataIndex: 'studentName', width: 110 },
        { title: '回复', dataIndex: 'replyCount', width: 70, align: 'center' },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '时间', dataIndex: 'createTime', width: 170 },
        { title: '操作', key: 'action', width: 80, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'title'">
          <div class="font-medium">{{ record.title }}</div>
          <div class="truncate text-xs text-gray-400">{{ record.content }}</div>
        </template>
        <template v-else-if="column.key === 'st'">
          <a-tag :color="STATUS_COLOR[record.status!]">{{ STATUS[record.status!] }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openReplies(record)">查看</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="发起提问" width="560px" @ok="submit">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="form.title" placeholder="用一句话概括你的问题" />
        <a-textarea v-model:value="form.content" :rows="4" placeholder="补充背景：你在做什么、卡在哪一步、已经尝试过什么" />
        <a-checkbox v-model:checked="form.anonymous">匿名发布</a-checkbox>
      </div>
    </a-modal>

    <a-drawer v-model:open="replyOpen" :title="current.title" width="min(560px, 92vw)">
      <div class="mb-2 whitespace-pre-wrap text-gray-600">{{ current.content }}</div>
      <a-divider orientation="left" plain>{{ replies.length }} 条回复</a-divider>
      <div class="flex flex-col gap-3">
        <div
          v-for="r in replies"
          :key="r.id"
          class="rounded border border-gray-100 p-3"
          :class="r.isAdopted === 1 ? 'bg-green-50' : ''"
        >
          <div class="mb-1 flex items-center justify-between">
            <span class="font-medium">
              {{ r.replierName }}
              <a-tag v-if="r.replierRole === 'teacher'" color="blue" class="ml-1">教师</a-tag>
              <a-tag v-else-if="r.replierRole === 'ai'" color="purple" class="ml-1">AI</a-tag>
              <a-tag v-if="r.isAdopted === 1" color="success" class="ml-1">已采纳</a-tag>
            </span>
            <a-button
              v-if="canModerate && r.isAdopted !== 1 && r.replierRole !== 'ai'"
              size="small"
              @click="doAdopt(r)"
            >
              采纳
            </a-button>
          </div>
          <div class="whitespace-pre-wrap text-sm">{{ r.content }}</div>
        </div>
        <a-empty v-if="replies.length === 0" description="还没有回复" />
      </div>
      <div class="mt-4 flex gap-2">
        <a-textarea v-model:value="replyText" :rows="3" placeholder="写下你的思路或解答" />
        <div class="flex flex-col gap-2">
          <a-button type="primary" :loading="replyLoading" @click="sendReply">回复</a-button>
          <a-button v-if="canModerate" @click="doClose">关闭议题</a-button>
        </div>
      </div>
    </a-drawer>
  </Page>
</template>
