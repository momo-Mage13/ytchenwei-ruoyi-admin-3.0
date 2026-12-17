<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PlanAPI } from '#/api/edu/plan';
import { QuizAPI } from '#/api/edu/quiz';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<QuizAPI.Quiz[]>([]);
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
    const res = await QuizAPI.getMy({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

// 作答
const answering = ref(false);
const quiz = ref<any>({});
const answers = ref<Record<string, string>>({});

async function startAnswer(row: QuizAPI.Quiz) {
  quiz.value = await QuizAPI.getDetail(row.id!);
  answers.value = {};
  answering.value = true;
}

const result = ref<any>(null);

async function submit() {
  result.value = await QuizAPI.submit({
    answers: Object.entries(answers.value).map(([questionId, answer]) => ({ answer, questionId })),
    quizId: quiz.value.id,
  });
  await load();
}

function parseOptions(json?: string) {
  if (!json) return [];
  try {
    const raw = JSON.parse(json);
    if (Array.isArray(raw)) return raw;
    return Object.entries(raw).map(([k, v]) => ({ label: `${k}. ${v}`, value: k }));
  } catch {
    return [];
  }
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
        { title: '测验', dataIndex: 'title' },
        { title: '题量', dataIndex: 'questionCount', width: 70, align: 'center' },
        { title: '时长', key: 'du', width: 90, align: 'center' },
        { title: '状态', key: 'st', width: 110, align: 'center' },
        { title: '操作', key: 'action', width: 100, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'du'">{{ record.duration }} 分钟</template>
        <template v-else-if="column.key === 'st'">
          <a-tag v-if="record.status === 2" color="warning">已结束</a-tag>
          <a-tag v-else-if="record.submitted" color="success">
            已作答 {{ record.myScore }} 分
          </a-tag>
          <a-tag v-else color="blue">待作答</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button
            v-if="!record.submitted && record.status === 1"
            type="link"
            size="small"
            @click="startAnswer(record)"
          >
            作答
          </a-button>
          <span v-else class="text-gray-300">—</span>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="answering" title="随堂测验作答" width="680px" @ok="submit">
      <div class="mb-2 text-gray-500">{{ quiz.description }}</div>
      <div class="flex flex-col gap-4">
        <div v-for="(q, idx) in quiz.questions || []" :key="q.questionId">
          <div class="mb-2 font-medium">{{ idx + 1 }}. {{ q.title }}</div>
          <a-radio-group v-model:value="answers[q.questionId]" class="flex flex-col gap-1">
            <a-radio v-for="opt in parseOptions(q.optionsJson)" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </a-radio>
          </a-radio-group>
        </div>
      </div>
      <a-alert
        v-if="result"
        class="mt-4"
        type="success"
        :message="`提交成功：答对 ${result.correct}/${result.total} 题，得分 ${result.score}`"
      />
    </a-modal>
  </Page>
</template>
