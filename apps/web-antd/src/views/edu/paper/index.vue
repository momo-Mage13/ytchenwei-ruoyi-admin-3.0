<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PaperAPI } from '#/api/edu/paper';
import { QuestionAPI } from '#/api/edu/question';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<PaperAPI.Paper[]>([]);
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
    const res = await PaperAPI.getList({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

// 新增/编辑
const open = ref(false);
const editing = ref<PaperAPI.Paper>({ courseId: '', title: '' });
const questions = ref<any[]>([]);

async function openEdit(row?: PaperAPI.Paper) {
  if (row) {
    const detail = await PaperAPI.getDetail(row.id!);
    editing.value = {
      courseId: String(detail.courseId),
      deadline: detail.deadline,
      difficulty: detail.difficulty,
      id: String(detail.id),
      knowledgeScope: detail.knowledgeScope,
      paperType: detail.paperType,
      questionIds: (detail.questions || []).map((q: any) => String(q.questionId)),
      scores: (detail.questions || []).map((q: any) => Number(q.score)),
      title: detail.title,
    };
  } else {
    editing.value = { courseId: courseId.value!, difficulty: 3, paperType: 'task', questionIds: [], title: '' };
  }
  const res = await QuestionAPI.getList({ pageNum: 1, pageSize: 200, courseId: courseId.value });
  questions.value = res?.rows || [];
  open.value = true;
}

async function save() {
  await PaperAPI.save(editing.value);
  open.value = false;
  await load();
}

async function doPublish(row: PaperAPI.Paper) {
  await PaperAPI.publish(row.id!);
  await load();
}

const STATUS = { 0: '草稿', 1: '已保存', 2: '已发布' } as Record<number, string>;
const STATUS_COLOR = { 0: 'default', 1: 'processing', 2: 'success' } as Record<number, string>;
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <a-select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        @change="load"
      />
      <a-button type="primary" @click="openEdit()">新建试卷/任务</a-button>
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
        { title: '标题', dataIndex: 'title' },
        { title: '类型', key: 'type', width: 80, align: 'center' },
        { title: '题量', dataIndex: 'questionCount', width: 70, align: 'center' },
        { title: '总分', dataIndex: 'totalScore', width: 80, align: 'center' },
        { title: '难度', key: 'diff', width: 80, align: 'center' },
        { title: '截止时间', dataIndex: 'deadline', width: 170 },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 180, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'type'">
          <a-tag :color="record.paperType === 'exam' ? 'blue' : 'purple'">
            {{ record.paperType === 'exam' ? '试卷' : '任务' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'diff'">{{ record.difficulty }} 星</template>
        <template v-else-if="column.key === 'st'">
          <a-tag :color="STATUS_COLOR[record.status!]">{{ STATUS[record.status!] }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
          <a-button v-if="record.status !== 2" type="link" size="small" @click="doPublish(record)">发布</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="组卷 / 任务编排" width="680px" @ok="save">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="editing.title" placeholder="试卷 / 任务标题" />
        <div class="flex gap-3">
          <a-select
            v-model:value="editing.paperType"
            style="width: 160px"
            :options="[
              { label: '任务', value: 'task' },
              { label: '试卷', value: 'exam' },
            ]"
          />
          <a-select
            v-model:value="editing.difficulty"
            style="width: 160px"
            :options="[1, 2, 3, 4, 5].map((n) => ({ label: `难度 ${n}`, value: n }))"
          />
          <a-date-picker
            v-model:value="editing.deadline"
            show-time
            style="flex: 1"
            placeholder="截止时间（选填）"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </div>
        <a-textarea
          v-model:value="editing.knowledgeScope"
          :rows="2"
          placeholder="知识点范围（选填，如：循环结构、数组）"
        />
        <a-select
          v-model:value="editing.questionIds"
          mode="multiple"
          placeholder="从题库选择题（按选择顺序排列）"
          :options="questions.map((q) => ({ label: `${q.title}（${q.type === 1 ? '单选' : '编程'}）`, value: String(q.id) }))"
          style="width: 100%"
        />
        <div class="text-xs text-gray-400">未单独设分值时，系统按题量自动均分 100 分。</div>
      </div>
    </a-modal>
  </Page>
</template>
