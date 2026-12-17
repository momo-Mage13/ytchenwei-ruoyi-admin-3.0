<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { TeachingAPI } from '#/api/teaching';

const router = useRouter();
const isTeacher = ref(false);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 10 }).catch(() => null);
  isTeacher.value = (page?.rows || []).length > 0;
});

interface Step {
  desc: string;
  path?: string;
  title: string;
}

const studentSteps = computed<Step[]>(() => [
  { desc: '登录后先看今日待办与通知，作业、测验、任务的截止时间都在这里。', path: '/student/workbench', title: '查看学习待办' },
  { desc: '按知识点顺序完成练习，答错的题会自动进入复盘清单。', path: '/student/practice', title: '完成练习与实训' },
  { desc: '在复盘清单里逐条标记已掌握，掌握度档案会随之更新。', path: '/student/review', title: '整理错题复盘' },
  { desc: '不会的题用启发式研讨理清思路，或到答疑区向老师和同学提问。', path: '/student/ai-chat', title: '用 AI 理清思路' },
  { desc: '在随堂测验与我的任务中作答，查看得分与教师反馈。', path: '/student/quiz', title: '参加测验与任务' },
]);

const teacherSteps = computed<Step[]>(() => [
  { desc: '上传课件、教案与教材，系统会同步到课程知识库供 AI 引用。', path: '/edu/course-center', title: '整理课程资源' },
  { desc: '发布作业、组卷并编排任务，学生端会自动生成待办与通知。', path: '/edu/paper', title: '发布作业与任务' },
  { desc: '发布随堂测验，课后查看每题正确率定位共性问题。', path: '/edu/quiz', title: '组织随堂测验' },
  { desc: '在看板查看出勤、完成率与薄弱知识点，用 AI 生成教学建议。', path: '/edu/teaching-board', title: '查看学情看板' },
  { desc: '在答疑区采纳优质解答、关闭已解决议题，沉淀为课程 FAQ。', path: '/edu/discuss', title: '处理研讨答疑' },
]);

const steps = computed(() => (isTeacher.value ? teacherSteps.value : studentSteps.value));
const done = ref<Record<number, boolean>>({});

function go(idx: number, path?: string) {
  done.value[idx] = true;
  if (path) {
    router.push(path);
  }
}
</script>

<template>
  <Page :auto-content-height="true">
    <a-alert
      class="mb-4"
      type="info"
      show-icon
      :message="isTeacher ? '教学工作台快速上手' : '学习空间快速上手'"
      :description="isTeacher
        ? '按下面五步走一遍，就能把课程资源、作业测验、学情看板和答疑串起来。'
        : '按下面五步走一遍，就能把待办、练习、复盘、AI 辅助和测验串起来。'"
    />

    <a-steps :current="Object.keys(done).length" direction="vertical" class="mx-auto max-w-720px">
      <a-step v-for="(s, i) in steps" :key="i" :status="done[i] ? 'finish' : 'process'">
        <template #title>
          <span class="font-medium">{{ s.title }}</span>
        </template>
        <template #description>
          <div class="text-sm text-gray-500">{{ s.desc }}</div>
          <a-button v-if="s.path" size="small" class="mt-1" @click="go(i, s.path)">前往</a-button>
        </template>
      </a-step>
    </a-steps>

    <a-divider orientation="left" plain>常用入口</a-divider>
    <div class="flex flex-wrap gap-2">
      <a-button v-for="s in steps" :key="s.title" size="small" @click="router.push(s.path!)">
        {{ s.title }}
      </a-button>
    </div>
  </Page>
</template>
