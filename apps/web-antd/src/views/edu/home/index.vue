<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { AnalyticsAPI } from '#/api/edu/analytics';
import { RecommendationAPI } from '#/api/edu/recommendation';
import { TrainingAPI } from '#/api/edu/training';

const router = useRouter();

const trainings = ref<any[]>([]);
const profile = ref<any>({});
const recommend = ref<any>({});

const continueTraining = computed(() =>
  trainings.value.find((t) => Number(t.progress ?? 0) < 100),
);

const passedStages = computed(() =>
  trainings.value.reduce((s, t) => s + Number(t.passedCount ?? 0), 0),
);

const quickLinks = [
  { path: '/student/training', icon: '🧪', title: '实训中心', desc: '关卡闯关实训' },
  { path: '/student/practice', icon: '✏️', title: '题库练习', icon2: '', desc: '选择题+编程题' },
  { path: '/student/homework-mine', icon: '📚', title: '我的作业', desc: '提交与结果' },
  { path: '/student/diagnose', icon: '🩺', title: '代码诊断', desc: 'AI定位代码问题' },
  { path: '/student/qa', icon: '💬', title: '智能答疑', desc: '课程知识库问答' },
  { path: '/student/plan', icon: '🗓️', title: '学习计划', desc: 'AI定制学习路径' },
];

onMounted(async () => {
  const [ts, pf, rc] = await Promise.all([
    TrainingAPI.myList(),
    AnalyticsAPI.myProfile(),
    RecommendationAPI.my(),
  ]);
  trainings.value = ts || [];
  profile.value = pf || {};
  recommend.value = rc || {};
});

function gotoWorkbench(id: string, courseId?: string) {
  router.push({
    path: '/student/workbench',
    query: { trainingId: id, ...(courseId ? { courseId } : {}) },
  });
}
</script>

<template>
  <Page>
    <!-- 继续实训 -->
    <a-card v-if="continueTraining" class="mb-4" size="small">
      <div class="flex flex-wrap items-center gap-6">
        <div class="flex-1" style="min-width: 260px">
          <div class="mb-1 text-lg font-semibold">
            🚀 继续实训：{{ continueTraining.name }}
          </div>
          <div class="text-sm text-gray-500">
            {{ continueTraining.intro }}
          </div>
        </div>
        <a-progress
          type="circle"
          :size="72"
          :percent="Number(continueTraining.progress ?? 0)"
        />
        <a-button
          type="primary"
          size="large"
          @click="gotoWorkbench(continueTraining.id, continueTraining.courseId)"
        >
          进入工作台
        </a-button>
      </div>
    </a-card>

    <!-- 学习统计 -->
    <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
      <a-card size="small">
        <a-statistic title="累计提交" :value="profile.totalSubmissions ?? 0" />
      </a-card>
      <a-card size="small">
        <a-statistic title="通过关卡" :value="passedStages" suffix="关" />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="平均分"
          :value="profile.avgScore ?? '-'"
          :precision="1"
        />
      </a-card>
      <a-card size="small">
        <a-statistic title="学习天数" :value="Number(profile.studyDays ?? 0)" suffix="天" />
      </a-card>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <!-- 个性化推荐 -->
      <a-card size="small" title="为你推荐">
        <div v-if="(recommend.weakPoints || []).length" class="mb-3">
          <span class="text-sm text-gray-500">薄弱知识点：</span>
          <a-tag v-for="w in recommend.weakPoints" :key="w" color="orange" class="mb-1">
            {{ w }}
          </a-tag>
        </div>
        <div
          v-for="item in recommend.items || []"
          :key="item.id"
          class="mb-2 flex items-center justify-between gap-2 rounded border px-3 py-2"
        >
          <div>
            <div class="text-sm font-medium">{{ item.title }}</div>
            <div class="text-xs text-gray-400">{{ item.reason }}</div>
          </div>
          <a-button
            v-if="item.type === 2"
            size="small"
            type="primary"
            ghost
            @click="gotoWorkbench(item.trainingId, item.courseId)"
          >
            去闯关
          </a-button>
        </div>
        <a-alert
          v-if="recommend.advice"
          :message="recommend.advice"
          type="info"
          show-icon
          class="mt-2"
        />
      </a-card>

      <!-- 快捷入口 -->
      <a-card size="small" title="快捷入口">
        <div class="grid grid-cols-3 gap-3">
          <div
            v-for="link in quickLinks"
            :key="link.path"
            class="cursor-pointer rounded-lg border p-3 text-center transition hover:border-blue-400 hover:shadow-sm"
            @click="router.push(link.path)"
          >
            <div class="text-2xl">{{ link.icon }}</div>
            <div class="mt-1 text-sm font-medium">{{ link.title }}</div>
            <div class="text-xs text-gray-400">{{ link.desc }}</div>
          </div>
        </div>
      </a-card>
    </div>
  </Page>
</template>
