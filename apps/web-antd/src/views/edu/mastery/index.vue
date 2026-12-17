<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Select } from 'ant-design-vue';

import { AnalyticsAPI } from '#/api/edu/analytics';

const profile = ref<any>({});
const dims = ref<any>({});
const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const loading = ref(false);

const radarRef = ref<EchartsUIType>();
const kpRef = ref<EchartsUIType>();
const { renderEcharts: renderRadar } = useEcharts(radarRef);
const { renderEcharts: renderKp } = useEcharts(kpRef);

onMounted(async () => {
  loading.value = true;
  try {
    profile.value = await AnalyticsAPI.masteryProfile();
    dims.value = profile.value.dims || {};
    courses.value = profile.value.courses || [];
    courseId.value = courses.value[0] ? String(courses.value[0]!.courseId) : undefined;
    renderRadarChart();
    renderKpChart();
  } finally {
    loading.value = false;
  }
});

const currentCourse = computed(() =>
  courses.value.find((c) => String(c.courseId) === courseId.value),
);

function renderRadarChart() {
  renderRadar({
    series: [
      {
        areaStyle: {},
        data: [
          { name: '练习正确率', value: dims.value.practiceCorrectRate ?? 0 },
          { name: '作业平均分', value: dims.value.homeworkAvgScore ?? 0 },
          { name: '实训通关率', value: dims.value.trainingPassRate ?? 0 },
          { name: '复盘掌握率', value: dims.value.reviewMasteryRate ?? 0 },
        ],
        name: '能力维度',
        type: 'radar',
      },
    ],
    radar: {
      indicator: [
        { max: 100, name: '练习正确率' },
        { max: 100, name: '作业平均分' },
        { max: 100, name: '实训通关率' },
        { max: 100, name: '复盘掌握率' },
      ],
      radius: '65%',
    },
    tooltip: {},
  });
}

function renderKpChart() {
  const kps = currentCourse.value?.knowledgePoints || [];
  renderKp({
    grid: { bottom: 60, containLabel: true, left: '1%', right: '1%', top: '6%' },
    series: [
      {
        data: kps.map((k: any) => (k.mastery === null ? 0 : Number(k.mastery))),
        itemStyle: { color: '#1677ff' },
        markLine: {
          data: [{ yAxis: 60, name: '薄弱线' }],
          lineStyle: { color: '#faad14', type: 'dashed' },
        },
        name: '掌握度',
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: { interval: 0, rotate: 30 },
      data: kps.map((k: any) => k.name),
      type: 'category',
    },
    yAxis: { max: 100, type: 'value' },
  });
}

watch(courseId, () => renderKpChart());
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <a-card size="small">
          <a-statistic
            title="练习正确率"
            :value="dims.practiceCorrectRate ?? 0"
            suffix="%"
            :precision="1"
          />
          <div class="mt-1 text-xs text-gray-400">
            {{ dims.practiceCorrect ?? 0 }} / {{ dims.practiceTotal ?? 0 }} 题
          </div>
        </a-card>
        <a-card size="small">
          <a-statistic title="作业平均分" :value="dims.homeworkAvgScore ?? '-'" :precision="1" />
          <div class="mt-1 text-xs text-gray-400">{{ dims.homeworkCount ?? 0 }} 次提交</div>
        </a-card>
        <a-card size="small">
          <a-statistic
            title="实训通关率"
            :value="dims.trainingPassRate ?? 0"
            suffix="%"
            :precision="1"
          />
          <div class="mt-1 text-xs text-gray-400">
            {{ dims.trainingStagePassed ?? 0 }} / {{ dims.trainingStageTotal ?? 0 }} 关
          </div>
        </a-card>
        <a-card size="small">
          <a-statistic
            title="复盘掌握率"
            :value="dims.reviewMasteryRate ?? 0"
            suffix="%"
            :precision="1"
          />
          <div class="mt-1 text-xs text-gray-400">
            {{ dims.reviewMastered ?? 0 }} / {{ dims.reviewTotal ?? 0 }} 条
          </div>
        </a-card>
      </div>

      <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <a-card size="small" title="能力画像">
          <EchartsUI ref="radarRef" height="300px" />
        </a-card>
        <a-card size="small">
          <template #title>
            知识点掌握度
            <Select
              v-model:value="courseId"
              size="small"
              class="ml-2"
              style="width: 180px"
              :options="courses.map((c) => ({ label: c.courseName, value: String(c.courseId) }))"
            />
          </template>
          <EchartsUI ref="kpRef" height="300px" />
        </a-card>
      </div>

      <a-card size="small" title="各课程平均掌握度">
        <a-table
          :data-source="courses"
          row-key="courseId"
          size="small"
          :pagination="false"
          :columns="[
            { title: '课程', dataIndex: 'courseName' },
            { title: '知识点数', key: 'kpCount', width: 100, align: 'center' },
            { title: '平均掌握度', key: 'avg', width: 140, align: 'center' },
            { title: '掌握情况', key: 'bar' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'kpCount'">
              {{ (record.knowledgePoints || []).length }}
            </template>
            <template v-else-if="column.key === 'avg'">
              {{ record.avgMastery === null ? '-' : Number(record.avgMastery).toFixed(1) }}
            </template>
            <template v-else-if="column.key === 'bar'">
              <a-progress
                :percent="Number(record.avgMastery || 0)"
                size="small"
                :stroke-color="Number(record.avgMastery || 0) >= 60 ? '#52c41a' : '#ff7a45'"
              />
            </template>
          </template>
        </a-table>
      </a-card>
    </a-spin>
  </Page>
</template>
