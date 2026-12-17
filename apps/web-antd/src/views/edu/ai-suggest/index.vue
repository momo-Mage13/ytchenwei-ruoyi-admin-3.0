<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { EduAiAPI } from '#/api/edu/ai';
import { PlanAPI } from '#/api/edu/plan';
import { TeachingAPI } from '#/api/teaching';

const isTeacher = ref(false);
const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const loading = ref(false);
const result = ref<Record<string, any> | null>(null);
const history = ref<any[]>([]);

onMounted(async () => {
  const teacherPage = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 }).catch(() => null);
  if ((teacherPage?.rows || []).length > 0) {
    isTeacher.value = true;
    courses.value = teacherPage!.rows;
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
  const records = await EduAiAPI.records({ pageNum: 1, pageSize: 10, type: 'suggest' }).catch(() => null);
  history.value = records?.rows || [];
});

async function run() {
  loading.value = true;
  result.value = null;
  try {
    result.value = await EduAiAPI.suggest(courseId.value);
    const records = await EduAiAPI.records({ pageNum: 1, pageSize: 10, type: 'suggest' });
    history.value = records?.rows || [];
  } finally {
    loading.value = false;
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
        :options="courses.map((c) => ({ label: c.courseName || c.title, value: String(c.id) }))"
      />
      <a-button type="primary" :loading="loading" @click="run">
        {{ isTeacher ? '生成教学建议' : '生成学习建议' }}
      </a-button>
    </div>

    <a-alert
      class="mb-3"
      type="info"
      show-icon
      :message="
        isTeacher
          ? '基于课程出勤、作业完成、测验正确率与薄弱知识点分布生成，每条建议都对应可执行的教学动作。'
          : '基于你的知识点掌握度、近期练习与作业记录生成，建议会随学习进展更新。'
      "
    />

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <a-card :title="isTeacher ? '教学建议' : '学习建议'" size="small" class="lg:col-span-2">
        <div v-if="result" class="flex flex-col gap-3">
          <div class="rounded bg-blue-50 p-3 text-sm">{{ result.summary }}</div>
          <div class="text-sm">
            <span class="font-medium">优先处理：</span>{{ result.focus }}
          </div>
          <a-divider orientation="left" plain>具体建议</a-divider>
          <div class="flex flex-col gap-2">
            <div
              v-for="(s, i) in result.suggestions || []"
              :key="i"
              class="flex gap-2 rounded border border-gray-100 p-3 text-sm"
            >
              <a-tag color="blue" class="shrink-0">{{ i + 1 }}</a-tag>
              <span>{{ s }}</span>
            </div>
          </div>
        </div>
        <a-empty v-else :description="isTeacher ? '点击上方按钮生成教学建议' : '点击上方按钮生成学习建议'" />
      </a-card>

      <a-card title="历史建议" size="small">
        <div class="flex flex-col gap-2">
          <div v-for="h in history" :key="h.id" class="rounded bg-gray-50 p-2 text-xs">
            <div class="text-gray-400">{{ h.createTime }}</div>
            <div class="line-clamp-3">{{ h.answer }}</div>
          </div>
          <a-empty v-if="history.length === 0" description="暂无记录" />
        </div>
      </a-card>
    </div>
  </Page>
</template>
