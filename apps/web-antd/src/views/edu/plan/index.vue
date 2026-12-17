<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { message, Modal } from 'ant-design-vue';

import { PlanAPI } from '#/api/edu/plan';
import { TrainingAPI } from '#/api/edu/training';

const router = useRouter();

const plans = ref<any[]>([]);
const loading = ref(false);
const generating = ref(false);
const days = ref(7);
const courseId = ref<string>('');

onMounted(async () => {
  await load();
  if (!courseId.value) {
    const mine = (await TrainingAPI.myList()) || [];
    courseId.value = String(mine[0]?.courseId || '');
  }
});

async function load() {
  loading.value = true;
  try {
    plans.value = (await PlanAPI.myPlans()) || [];
    if (plans.value[0]) {
      courseId.value = String(plans.value[0]!.courseId || courseId.value);
    }
  } finally {
    loading.value = false;
  }
}

async function handleGenerate() {
  if (!courseId.value) {
    message.warning('未找到你的课程，请先加入课程');
    return;
  }
  generating.value = true;
  try {
    await PlanAPI.generate(courseId.value, days.value);
    message.success('AI学习计划已生成');
    await load();
  } finally {
    generating.value = false;
  }
}

function handleDelete(id: string) {
  Modal.confirm({
    title: '确认删除该学习计划？',
    okType: 'danger',
    onOk: async () => {
      await PlanAPI.deletePlan(id);
      await load();
    },
  });
}

const checking = ref<string>('');

async function handleCheck(step: any) {
  if (step.autoSync === 1) {
    message.info('该步骤与学习活动关联，完成对应练习/实训/作业后自动打卡');
    return;
  }
  checking.value = step.id;
  try {
    await PlanAPI.checkStep(step.id);
    message.success('打卡成功');
    await load();
  } finally {
    checking.value = '';
  }
}

function gotoActivity(step: any) {
  // activityType: 1练习 2作业 3实训关卡 4知识点阅读
  if (step.activityType === 1) {
    router.push('/student/practice');
  } else if (step.activityType === 2) {
    router.push('/student/homework-mine');
  } else if (step.activityType === 3 && step.trainingId) {
    router.push({
      path: '/student/workbench',
      query: { trainingId: step.trainingId, stageId: step.activityId },
    });
  } else {
    router.push('/student/training');
  }
}

const typeMeta: Record<number, { icon: string; label: string }> = {
  1: { icon: '✏️', label: '练习' },
  2: { icon: '📚', label: '作业' },
  3: { icon: '🧪', label: '实训关卡' },
  4: { icon: '📖', label: '学习' },
};
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">计划天数：</span>
      <a-radio-group v-model:value="days" :disabled="generating">
        <a-radio-button :value="3">3天</a-radio-button>
        <a-radio-button :value="7">7天</a-radio-button>
        <a-radio-button :value="14">14天</a-radio-button>
      </a-radio-group>
      <a-button type="primary" :loading="generating" @click="handleGenerate">
        ✨ AI生成学习计划
      </a-button>
      <span class="text-xs text-gray-400">
        计划从真实课程活动（练习/作业/实训关卡）中选材，完成活动后步骤自动打卡
      </span>
    </div>

    <a-spin :spinning="loading">
      <div class="space-y-4">
        <a-card v-for="plan in plans" :key="plan.id" size="small">
          <template #title>
            {{ plan.pathName }}
            <a-tag class="ml-2" :color="plan.status === '1' ? 'success' : 'processing'">
              {{ plan.status === '1' ? '已完成' : '进行中' }}
            </a-tag>
          </template>
          <template #extra>
            <a-popconfirm title="确认删除该计划？" @confirm="handleDelete(plan.id)">
              <a-button danger size="small">删除</a-button>
            </a-popconfirm>
          </template>

          <div class="mb-3 flex items-center gap-3">
            <a-progress
              class="flex-1"
              :percent="Number(plan.progress ?? 0)"
              :status="Number(plan.progress ?? 0) >= 100 ? 'success' : 'active'"
            />
            <span class="text-sm">
              {{ plan.currentStep ?? 0 }}/{{ plan.totalSteps ?? 0 }} 步
            </span>
          </div>

          <a-timeline>
            <a-timeline-item
              v-for="step in plan.steps"
              :key="step.id"
              :color="step.status === 1 ? 'green' : 'gray'"
            >
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-medium">{{ step.title }}</span>
                <a-tag size="small">
                  {{ (typeMeta[step.activityType] || {}).icon }}
                  {{ (typeMeta[step.activityType] || {}).label }}
                </a-tag>
                <a-tag v-if="step.autoSync === 1" color="blue" size="small">自动同步</a-tag>
                <a-tag v-if="step.status === 1" color="success" size="small">已完成</a-tag>
                <a-button
                  v-if="step.status !== 1 && step.activityType && step.activityType !== 4"
                  size="small"
                  type="primary"
                  ghost
                  @click="gotoActivity(step)"
                >
                  去完成
                </a-button>
                <a-button
                  v-else-if="step.status !== 1"
                  size="small"
                  :loading="checking === step.id"
                  @click="handleCheck(step)"
                >
                  手动打卡
                </a-button>
              </div>
              <div v-if="step.activityName" class="text-xs text-gray-400">
                {{ step.activityName }}
              </div>
            </a-timeline-item>
          </a-timeline>
        </a-card>

        <a-empty v-if="!loading && !plans.length" description="还没有学习计划，点击上方按钮让AI为你定制一份" />
      </div>
    </a-spin>
  </Page>
</template>
