<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Select } from 'ant-design-vue';

import { AnalyticsAPI } from '#/api/edu/analytics';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const quality = ref<any>({});
const loading = ref(false);

const distRef = ref<EchartsUIType>();
const weakRef = ref<EchartsUIType>();
const { renderEcharts: renderDist } = useEcharts(distRef);
const { renderEcharts: renderWeak } = useEcharts(weakRef);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await load();
  }
});

async function load() {
  if (!courseId.value) return;
  loading.value = true;
  try {
    quality.value = await AnalyticsAPI.courseQuality(courseId.value);
    renderCharts();
  } finally {
    loading.value = false;
  }
}

function renderCharts() {
  const d = quality.value.distribution || {};
  renderDist({
    grid: { bottom: 0, containLabel: true, left: '1%', right: '1%', top: '8%' },
    series: [
      {
        barWidth: 36,
        data: [
          { itemStyle: { color: '#52c41a' }, value: d.excellent ?? 0 },
          { itemStyle: { color: '#1677ff' }, value: d.good ?? 0 },
          { itemStyle: { color: '#faad14' }, value: d.medium ?? 0 },
          { itemStyle: { color: '#fa8c16' }, value: d.pass ?? 0 },
          { itemStyle: { color: '#ff4d4f' }, value: d.fail ?? 0 },
        ],
        name: '人数',
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      data: ['优秀≥90', '良好80-89', '中等70-79', '及格60-69', '不及格<60'],
      type: 'category',
    },
    yAxis: { minInterval: 1, type: 'value' },
  });

  const weak = quality.value.weakPoints || [];
  renderWeak({
    grid: { bottom: 0, containLabel: true, left: '1%', right: '6%', top: '6%' },
    series: [
      {
        data: weak.map((k: any) => Number(k.mastery)),
        itemStyle: { color: '#ff7a45' },
        label: { position: 'right', show: true },
        name: '掌握度',
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { max: 100, type: 'value' },
    yAxis: {
      axisLabel: { interval: 0 },
      data: weak.map((k: any) => k.name),
      inverse: true,
      type: 'category',
    },
  });
}

watch(courseId, () => load());
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 260px"
        placeholder="选择课程"
      />
    </div>

    <a-spin :spinning="loading">
      <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <a-card size="small">
          <a-statistic title="学生数" :value="quality.studentCount ?? 0" suffix="人" />
        </a-card>
        <a-card size="small">
          <a-statistic title="平均分" :value="quality.avgScore ?? '-'" :precision="1" />
        </a-card>
        <a-card size="small">
          <a-statistic
            title="及格率"
            :value="quality.passRate ?? 0"
            suffix="%"
            :precision="1"
            :value-style="{ color: '#cf1322' }"
          />
        </a-card>
        <a-card size="small">
          <a-statistic title="提交率" :value="quality.submitRate ?? 0" suffix="%" :precision="1" />
        </a-card>
        <a-card size="small">
          <a-statistic title="作业批阅率" :value="quality.reviewRate ?? 0" suffix="%" :precision="1" />
        </a-card>
        <a-card size="small">
          <a-statistic title="近7天活跃" :value="quality.activeStudents7d ?? 0" suffix="人" />
        </a-card>
      </div>

      <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <a-card size="small" title="成绩分布（按学生平均分分档）">
          <EchartsUI ref="distRef" height="300px" />
        </a-card>
        <a-card size="small" title="薄弱知识点 TOP5">
          <div v-if="(quality.weakPoints || []).length === 0" class="text-gray-400">
            暂无作答数据
          </div>
          <EchartsUI v-else ref="weakRef" height="300px" />
        </a-card>
      </div>

      <a-card size="small">
        <template #title>
          需关注学生
          <span class="ml-2 text-xs text-gray-400">
            零提交或平均分低于 60（共 {{ (quality.attentionStudents || []).length }} 人）
          </span>
        </template>
        <a-table
          :data-source="quality.attentionStudents || []"
          row-key="userId"
          size="middle"
          :pagination="false"
          :columns="[
            { title: '姓名', dataIndex: 'name', width: 120 },
            { title: '学号', dataIndex: 'studentNo', width: 140 },
            { title: '班级', dataIndex: 'clazz', width: 140 },
            { title: '平均分', key: 'avg', width: 100, align: 'center' },
            { title: '提交数', dataIndex: 'submissionCount', width: 100, align: 'center' },
            { title: '原因', dataIndex: 'reason' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'avg'">
              {{ record.avgScore === null ? '-' : Number(record.avgScore).toFixed(1) }}
            </template>
          </template>
        </a-table>
      </a-card>
    </a-spin>
  </Page>
</template>
