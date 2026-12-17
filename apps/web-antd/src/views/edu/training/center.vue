<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { TrainingAPI } from '#/api/edu/training';

const router = useRouter();
const trainings = ref<any[]>([]);
const loading = ref(false);

onMounted(async () => {
  loading.value = true;
  try {
    trainings.value = (await TrainingAPI.myList()) || [];
  } finally {
    loading.value = false;
  }
});

function enter(id: string, courseId?: string) {
  router.push({
    path: '/student/workbench',
    query: { trainingId: id, ...(courseId ? { courseId } : {}) },
  });
}
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <a-card v-for="t in trainings" :key="t.id" size="small" class="flex flex-col">
          <template #title>
            <span class="text-base">{{ t.name }}</span>
          </template>
          <template #extra>
            <a-tag :color="t.gateMode === 1 ? 'orange' : 'green'">
              {{ t.gateMode === 1 ? '闯关制' : '自由模式' }}
            </a-tag>
          </template>
          <p class="mb-3 line-clamp-3 min-h-[60px] text-sm text-gray-500">
            {{ t.intro }}
          </p>
          <div class="mb-3 flex items-center gap-4 text-xs text-gray-400">
            <span>{{ t.stageCount }} 关</span>
            <span>已过 {{ t.passedCount ?? 0 }} 关</span>
            <span v-if="t.hours">{{ t.hours }} 学时</span>
            <span>难度 {{ '★'.repeat(Number(t.difficulty ?? 1)) }}</span>
          </div>
          <div class="mb-3 flex items-center gap-3">
            <a-progress
              class="flex-1"
              :percent="Number(t.progress ?? 0)"
              :status="Number(t.progress ?? 0) >= 100 ? 'success' : 'active'"
              size="small"
            />
            <span class="text-sm font-medium">{{ t.progress ?? 0 }}%</span>
          </div>
          <a-button type="primary" block @click="enter(t.id, t.courseId)">
            {{ Number(t.progress ?? 0) >= 100 ? '复习巩固' : '进入工作台' }}
          </a-button>
        </a-card>
      </div>
      <a-empty v-if="!loading && !trainings.length" description="暂无已发布实训" />
    </a-spin>
  </Page>
</template>
