<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { AnalyticsAPI } from '#/api/edu/analytics';
import { TrainingAPI } from '#/api/edu/training';

const profile = ref<any>({});
const trainings = ref<any[]>([]);
const loading = ref(false);

const radarRef = ref<EchartsUIType>();
const { renderEcharts: renderRadar } = useEcharts(radarRef);

onMounted(async () => {
  loading.value = true;
  try {
    const [p, ts] = await Promise.all([
      AnalyticsAPI.myProfile(),
      TrainingAPI.myList(),
    ]);
    profile.value = p || {};
    trainings.value = ts || [];

    const km = (p.knowledgeMastery || []).slice(0, 12);
    renderRadar({
      radar: {
        indicator: km.map((k: any) => ({ name: k.name, max: 100 })),
        radius: '65%',
      },
      series: [
        {
          areaStyle: { opacity: 0.3 },
          data: [
            {
              name: '我的掌握度',
              value: km.map((k: any) => (k.mastery === null || k.mastery === undefined ? 0 : Number(k.mastery))),
            },
          ],
          type: 'radar',
        },
      ],
      tooltip: {},
    });
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <!-- 总览 -->
      <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <a-card size="small">
          <a-statistic title="累计提交" :value="profile.totalSubmissions ?? 0" />
        </a-card>
        <a-card size="small">
          <a-statistic title="作业提交" :value="Number(profile.homeworkCount ?? 0)" />
        </a-card>
        <a-card size="small">
          <a-statistic title="练习记录" :value="Number(profile.exerciseCount ?? 0)" />
        </a-card>
        <a-card size="small">
          <a-statistic title="代码诊断" :value="Number(profile.diagnosisCount ?? 0)" />
        </a-card>
        <a-card size="small">
          <a-statistic title="实训提交" :value="Number(profile.trainingCount ?? 0)" />
        </a-card>
        <a-card size="small">
          <a-statistic title="平均分" :value="profile.avgScore ?? '-'" :precision="1" />
        </a-card>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <a-card size="small" title="知识点掌握度雷达">
          <EchartsUI ref="radarRef" height="360px" />
        </a-card>

        <a-card size="small" title="实训闯关进度">
          <div v-for="t in trainings" :key="t.id" class="mb-4">
            <div class="mb-1 flex items-center gap-2 text-sm font-medium">
              {{ t.name }}
              <a-tag :color="t.gateMode === 1 ? 'orange' : 'green'">
                {{ t.gateMode === 1 ? '闯关制' : '自由' }}
              </a-tag>
            </div>
            <div class="flex items-center gap-3">
              <a-progress
                class="flex-1"
                :percent="Number(t.progress ?? 0)"
                :status="Number(t.progress ?? 0) >= 100 ? 'success' : 'active'"
              />
              <span class="whitespace-nowrap text-xs text-gray-500">
                {{ t.passedCount ?? 0 }}/{{ t.stageCount }} 关
              </span>
            </div>
          </div>
          <a-empty v-if="!trainings.length" description="暂无实训记录" />
          <div class="mt-2 text-xs text-gray-400">
            学习天数：{{ Number(profile.studyDays ?? 0) }} 天 · 数据来自你的全部提交记录
          </div>
        </a-card>
      </div>
    </a-spin>
  </Page>
</template>
