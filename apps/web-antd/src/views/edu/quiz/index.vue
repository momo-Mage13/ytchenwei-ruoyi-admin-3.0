<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Select } from 'ant-design-vue';

import { QuestionAPI } from '#/api/edu/question';
import { QuizAPI } from '#/api/edu/quiz';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<QuizAPI.Quiz[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await load();
  }
});

async function load() {
  loading.value = true;
  try {
    const res = await QuizAPI.getList({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

// 新增/编辑
const open = ref(false);
const editing = ref<QuizAPI.Quiz>({ courseId: '', title: '' });
const questions = ref<any[]>([]);

async function openEdit(row?: QuizAPI.Quiz) {
  editing.value = row
    ? { ...row }
    : { courseId: courseId.value!, duration: 10, title: '', questionIds: [] };
  questions.value = (await QuestionAPI.getList({ pageNum: 1, pageSize: 200, courseId: courseId.value }))?.rows || [];
  open.value = true;
}

async function save() {
  await QuizAPI.save(editing.value);
  open.value = false;
  await load();
}

async function doPublish(row: QuizAPI.Quiz) {
  await QuizAPI.publish(row.id!);
  await load();
}

async function doFinish(row: QuizAPI.Quiz) {
  await QuizAPI.finish(row.id!);
  await load();
}

// 统计
const statsOpen = ref(false);
const stats = ref<any>({});
async function openStats(row: QuizAPI.Quiz) {
  stats.value = await QuizAPI.stats(row.id!);
  statsOpen.value = true;
}

const STATUS = { 0: '草稿', 1: '已发布', 2: '已结束' } as Record<number, string>;
const STATUS_COLOR = { 0: 'default', 1: 'success', 2: 'warning' } as Record<number, string>;
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        @change="load"
      />
      <a-button type="primary" @click="openEdit()">新建测验</a-button>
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
        { title: '测验', dataIndex: 'title' },
        { title: '题量', dataIndex: 'questionCount', width: 70, align: 'center' },
        { title: '作答人数', dataIndex: 'answeredCount', width: 100, align: 'center' },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '时长', key: 'du', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 240, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'st'">
          <a-tag :color="STATUS_COLOR[record.status!]">{{ STATUS[record.status!] }}</a-tag>
        </template>
        <template v-else-if="column.key === 'du'">
          {{ record.duration }} 分钟
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
          <a-button v-if="record.status === 0" type="link" size="small" @click="doPublish(record)">发布</a-button>
          <a-button v-if="record.status === 1" type="link" size="small" @click="doFinish(record)">结束</a-button>
          <a-button type="link" size="small" @click="openStats(record)">统计</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="编辑测验" width="640px" @ok="save">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="editing.title" placeholder="测验标题" />
        <a-input v-model:value="editing.description" placeholder="测验说明（选填）" />
        <a-input-number v-model:value="editing.duration" :min="1" addon-after="分钟" style="width: 160px" />
        <a-select
          v-model:value="editing.questionIds"
          mode="multiple"
          placeholder="选择题库中的选择题"
          :options="questions.map((q) => ({ label: q.title, value: String(q.id) }))"
          style="width: 100%"
        />
      </div>
    </a-modal>

    <a-drawer v-model:open="statsOpen" title="测验统计" width="min(480px, 92vw)">
      <a-descriptions :column="2" size="small" bordered>
        <a-descriptions-item label="题目数">{{ stats.questionCount }}</a-descriptions-item>
        <a-descriptions-item label="参与人数">{{ stats.studentCount }}</a-descriptions-item>
        <a-descriptions-item label="作答总数">{{ stats.answerCount }}</a-descriptions-item>
        <a-descriptions-item label="整体正确率">{{ stats.correctRate ?? '-' }}%</a-descriptions-item>
      </a-descriptions>
      <div class="mt-3">每题正确率</div>
      <div class="mt-2 flex flex-col gap-2">
        <div v-for="q in stats.perQuestion || []" :key="q.questionId">
          <div class="text-xs text-gray-500">{{ q.title }}</div>
          <a-progress
            :percent="Number(q.correctRate || 0)"
            size="small"
            :stroke-color="Number(q.correctRate || 0) >= 60 ? '#52c41a' : '#ff7a45'"
          />
        </div>
      </div>
    </a-drawer>
  </Page>
</template>
