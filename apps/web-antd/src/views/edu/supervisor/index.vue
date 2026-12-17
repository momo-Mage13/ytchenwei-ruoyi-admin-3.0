<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { AdvisorAPI } from '#/api/edu/advisor';

const rows = ref<Array<Record<string, any>>>([]);
const risks = ref<AdvisorAPI.Risk[]>([]);
const loading = ref(false);
const scanning = ref(false);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    rows.value = (await AdvisorAPI.getOverview()) || [];
    const page = await AdvisorAPI.getRisks({ pageNum: 1, pageSize: 20, status: 0 });
    risks.value = page.rows || [];
  } finally {
    loading.value = false;
  }
}

async function scan() {
  scanning.value = true;
  try {
    await AdvisorAPI.detectRisks();
    await load();
  } finally {
    scanning.value = false;
  }
}

const RISK_TEXT: Record<string, string> = { absent: '缺勤', decline: '成绩下滑', fail: '挂科风险', late: '迟交' };
const RISK_COLOR: Record<string, string> = { 1: 'orange', 2: 'red', 3: 'volcano' };
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex items-center justify-between">
      <span class="text-sm text-gray-500">按课程汇总学生规模、缺勤、学业预警与待复盘错题，用于院系级教学督导。</span>
      <a-button type="primary" :loading="scanning" @click="scan">运行预警扫描</a-button>
    </div>

    <a-table
      :data-source="rows"
      :loading="loading"
      :row-key="(r: any) => r.courseId"
      size="middle"
      :pagination="false"
      :columns="[
        { title: '课程', dataIndex: 'courseName' },
        { title: '任课教师', dataIndex: 'teacher', width: 120 },
        { title: '学生数', dataIndex: 'studentCount', width: 90, align: 'center' },
        { title: '旷课人次', dataIndex: 'absentCount', width: 100, align: 'center' },
        { title: '未处理预警', key: 'risk', width: 110, align: 'center' },
        { title: '待复盘错题', dataIndex: 'pendingReviewCount', width: 110, align: 'center' },
      ]"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'risk'">
          <a-tag :color="record.riskCount > 0 ? 'red' : 'green'">{{ record.riskCount }}</a-tag>
        </template>
      </template>
    </a-table>

    <a-divider orientation="left" plain>待处理预警（前 20 条）</a-divider>
    <div class="flex flex-col gap-2">
      <div v-for="r in risks" :key="r.id" class="flex flex-wrap items-center gap-2 rounded border border-gray-100 p-2 text-sm">
        <a-tag :color="RISK_COLOR[r.level]">{{ RISK_TEXT[r.riskType] || r.riskType }}</a-tag>
        <span class="font-medium">{{ r.studentName }}</span>
        <span class="text-gray-500">{{ r.courseName }}</span>
        <span class="flex-1 text-gray-500">{{ r.detail }}</span>
        <span class="text-xs text-gray-400">{{ r.detectedTime }}</span>
        <a-button size="small" @click="AdvisorAPI.handleRisk(r.id, 1).then(load)">已约谈</a-button>
      </div>
      <a-empty v-if="risks.length === 0" description="暂无待处理预警，可运行一次扫描" />
    </div>
  </Page>
</template>
