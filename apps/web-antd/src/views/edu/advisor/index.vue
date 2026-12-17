<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { AdvisorAPI } from '#/api/edu/advisor';
import { TeachingAPI } from '#/api/teaching';

const students = ref<Array<Record<string, any>>>([]);
const loading = ref(false);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    students.value = (await AdvisorAPI.getMyStudents()) || [];
  } finally {
    loading.value = false;
  }
}

// 分配学生
const assignOpen = ref(false);
const candidates = ref<any[]>([]);
const selected = ref<string[]>([]);

async function openAssign() {
  const page = await TeachingAPI.getStudentList({ pageNum: 1, pageSize: 200 }).catch(() => null);
  candidates.value = (page?.rows || []).filter((s: any) => s.userId);
  assignOpen.value = true;
}

async function submitAssign() {
  await AdvisorAPI.assign(selected.value);
  assignOpen.value = false;
  await load();
}

async function unassign(row: Record<string, any>) {
  await AdvisorAPI.unassign(String(row.studentId));
  await load();
}

// 详情
const detailOpen = ref(false);
const detail = ref<Record<string, any>>({});
const RISK_TEXT: Record<string, string> = { absent: '缺勤', decline: '成绩下滑', fail: '挂科风险', late: '迟交' };
const RISK_COLOR: Record<string, string> = { 1: 'orange', 2: 'red', 3: 'volcano' };

async function openDetail(row: Record<string, any>) {
  detail.value = await AdvisorAPI.getStudentDetail(String(row.studentId));
  detailOpen.value = true;
}

async function handle(r: Record<string, any>, status: number) {
  await AdvisorAPI.handleRisk(String(r.id), status);
  detail.value = await AdvisorAPI.getStudentDetail(String(detail.value.studentId));
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex items-center justify-between">
      <span class="text-sm text-gray-500">仅显示分配给你的指导学生；点击学生查看待复盘错题与学业预警。</span>
      <a-button type="primary" @click="openAssign">分配指导学生</a-button>
    </div>

    <a-table
      :data-source="students"
      :loading="loading"
      :row-key="(r: any) => r.studentId"
      size="middle"
      :pagination="false"
      :columns="[
        { title: '学生', dataIndex: 'studentName', width: 140 },
        { title: '账号', dataIndex: 'userName', width: 140 },
        { title: '在修课程', dataIndex: 'courseCount', width: 100, align: 'center' },
        { title: '待复盘错题', dataIndex: 'pendingReview', width: 110, align: 'center' },
        { title: '预警', key: 'risk', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 150, align: 'center' },
      ]"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'risk'">
          <a-badge :count="record.riskCount" :offset="[0, -2]" />
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
          <a-popconfirm title="解除该指导关系？" @confirm="unassign(record)">
            <a-button type="link" size="small" danger>解除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>
    <a-empty v-if="!loading && students.length === 0" description="还没有分配指导学生，点击右上角分配" />

    <a-modal v-model:open="assignOpen" title="分配指导学生" width="520px" @ok="submitAssign">
      <a-select
        v-model:value="selected"
        mode="multiple"
        style="width: 100%"
        placeholder="选择学生"
        :options="candidates.map((s) => ({ label: `${s.name}（${s.studentNo}）`, value: String(s.userId) }))"
      />
    </a-modal>

    <a-drawer v-model:open="detailOpen" :title="String(detail.studentName || '学生')" width="min(560px, 92vw)">
      <a-descriptions :column="2" size="small" class="mb-3">
        <a-descriptions-item label="在修课程">{{ detail.courseCount }}</a-descriptions-item>
        <a-descriptions-item label="待复盘错题">{{ detail.pendingReview }}</a-descriptions-item>
        <a-descriptions-item label="预警">{{ detail.riskCount }}</a-descriptions-item>
      </a-descriptions>
      <a-divider orientation="left" plain>学业预警</a-divider>
      <div class="flex flex-col gap-2">
        <div v-for="r in detail.risks || []" :key="r.id" class="rounded border border-gray-100 p-3 text-sm">
          <div class="flex items-center justify-between">
            <span>
              <a-tag :color="RISK_COLOR[r.level]">{{ RISK_TEXT[r.riskType] || r.riskType }}</a-tag>
              {{ r.detail }}
            </span>
            <span class="text-xs text-gray-400">{{ r.detectedTime }}</span>
          </div>
          <div class="mt-2 flex gap-2">
            <a-tag v-if="r.status === 0">待处理</a-tag>
            <a-tag v-else-if="r.status === 1" color="blue">已约谈</a-tag>
            <a-tag v-else color="green">已解除</a-tag>
            <template v-if="r.status === 0">
              <a-button size="small" @click="handle(r, 1)">标记已约谈</a-button>
              <a-button size="small" @click="handle(r, 2)">解除</a-button>
            </template>
          </div>
        </div>
        <a-empty v-if="(detail.risks || []).length === 0" description="暂无预警" />
      </div>
    </a-drawer>
  </Page>
</template>
