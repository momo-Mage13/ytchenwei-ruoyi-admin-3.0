<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PaperAPI } from '#/api/edu/paper';
import { PlanAPI } from '#/api/edu/plan';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<PaperAPI.Paper[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);

onMounted(async () => {
  const plans = await PlanAPI.myPlans();
  const map = new Map<string, any>();
  (plans || []).forEach((p: any) => {
    if (p.courseId && !map.has(String(p.courseId))) {
      map.set(String(p.courseId), { courseId: p.courseId, courseName: p.courseName || p.title });
    }
  });
  courses.value = [...map.values()];
  courseId.value = courses.value[0] ? String(courses.value[0]!.courseId) : undefined;
  await load();
});

async function load() {
  loading.value = true;
  try {
    const res = await PaperAPI.getMy({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

const open = ref(false);
const detail = ref<any>({});

async function view(row: PaperAPI.Paper) {
  detail.value = await PaperAPI.getDetail(row.id!);
  open.value = true;
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex items-center gap-3">
      <span class="font-medium">课程：</span>
      <a-select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.courseName || c.courseId, value: String(c.courseId) }))"
        @change="load"
      />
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
        { title: '任务 / 试卷', dataIndex: 'title' },
        { title: '类型', key: 'type', width: 80, align: 'center' },
        { title: '题量', dataIndex: 'questionCount', width: 70, align: 'center' },
        { title: '总分', dataIndex: 'totalScore', width: 80, align: 'center' },
        { title: '难度', key: 'diff', width: 80, align: 'center' },
        { title: '截止时间', dataIndex: 'deadline', width: 170 },
        { title: '操作', key: 'action', width: 90, align: 'center' },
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
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="view(record)">查看</a-button>
        </template>
      </template>
    </a-table>

    <a-drawer v-model:open="open" :title="detail.title" width="min(560px, 92vw)">
      <a-descriptions :column="2" size="small" class="mb-3">
        <a-descriptions-item label="题量">{{ detail.questionCount }}</a-descriptions-item>
        <a-descriptions-item label="总分">{{ detail.totalScore }}</a-descriptions-item>
        <a-descriptions-item label="难度">{{ detail.difficulty }} 星</a-descriptions-item>
        <a-descriptions-item label="截止">{{ detail.deadline || '无' }}</a-descriptions-item>
        <a-descriptions-item label="知识点" :span="2">{{ detail.knowledgeScope || '—' }}</a-descriptions-item>
      </a-descriptions>
      <div class="mb-2 font-medium">题目清单</div>
      <div class="flex flex-col gap-3">
        <div v-for="(q, idx) in detail.questions || []" :key="q.questionId" class="rounded border border-gray-100 p-3">
          <div>{{ idx + 1 }}. {{ q.title }} <span class="text-gray-400">（{{ q.score }} 分）</span></div>
          <div class="text-xs text-gray-400">{{ q.type === 1 ? '单选题' : '编程题' }}</div>
        </div>
      </div>
      <a-alert
        class="mt-4"
        type="info"
        message="编程题请在「实训」或「作业」中提交代码；单选题按教师要求在课堂或测验中作答。"
      />
    </a-drawer>
  </Page>
</template>
