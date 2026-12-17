<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { RecommendationAPI } from '#/api/edu/recommendation';

const router = useRouter();
const loading = ref(false);
const data = ref<any>({});
const weakPoints = ref<string[]>([]);
const items = ref<any[]>([]);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    data.value = await RecommendationAPI.my();
    weakPoints.value = data.value.weakPoints || [];
    items.value = data.value.items || [];
  } finally {
    loading.value = false;
  }
}

const TYPE_TEXT = { 1: '练习题', 2: '实训关卡', 3: '作业' } as Record<number, string>;
const TYPE_COLOR = { 1: 'blue', 2: 'purple', 3: 'orange' } as Record<number, string>;

function go(item: any) {
  const map: Record<number, string> = {
    1: '/student/practice',
    2: '/student/training',
    3: '/student/homework-mine',
  };
  router.push({ path: map[item.type] || '/student' });
}

function fmtTime(value?: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '';
}
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <a-card size="small" class="mb-4">
        <template #title>
          补强建议
          <a-button type="link" size="small" @click="load">刷新</a-button>
        </template>
        <div class="text-gray-600">{{ data.advice || '暂无建议，先完成练习后我再为你规划。' }}</div>
        <div class="mt-3 flex flex-wrap gap-2">
          <span class="text-gray-500">薄弱知识点：</span>
          <template v-if="weakPoints.length > 0">
            <a-tag v-for="wp in weakPoints" :key="wp" color="orange">{{ wp }}</a-tag>
          </template>
          <span v-else class="text-gray-400">暂无</span>
        </div>
      </a-card>

      <a-card size="small" :title="`推荐任务（${items.length}）`">
        <a-empty v-if="items.length === 0" description="当前没有待补强的任务" />
        <div v-else class="flex flex-col gap-2">
          <div
            v-for="item in items"
            :key="item.type + '-' + item.id"
            class="flex items-center justify-between rounded border border-gray-100 px-3 py-2"
          >
            <div class="flex items-center gap-2">
              <a-tag :color="TYPE_COLOR[item.type]">{{ TYPE_TEXT[item.type] }}</a-tag>
              <span>{{ item.title }}</span>
              <span class="text-xs text-gray-400">{{ item.reason }}</span>
              <span v-if="item.deadline" class="text-xs text-red-500">
                截止 {{ fmtTime(item.deadline) }}
              </span>
            </div>
            <a-button type="primary" size="small" @click="go(item)">去完成</a-button>
          </div>
        </div>
      </a-card>
    </a-spin>
  </Page>
</template>
