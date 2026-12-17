<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { HomeworkAPI } from '#/api/edu/homework';

import HomeworkSubmitDrawer from '../components/HomeworkSubmitDrawer.vue';
import { formatDateTime } from '../components/format';

const homeworks = ref<any[]>([]);
const loading = ref(false);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    homeworks.value = (await HomeworkAPI.myList()) || [];
  } finally {
    loading.value = false;
  }
}

function fmtDate(ms?: number) {
  return formatDateTime(ms);
}

function daysLeft(ms?: number) {
  if (!ms) return Number.NaN;
  return Math.ceil((ms - Date.now()) / 86_400_000);
}

// ===== 提交抽屉 =====
const open = ref(false);
const hw = ref<any>({});

function openSubmit(row: any) {
  hw.value = row;
  open.value = true;
}
</script>

<template>
  <Page :auto-content-height="true">
    <a-table
      :data-source="homeworks"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="false"
      :columns="[
        { title: '课程', dataIndex: 'courseName', width: 150, ellipsis: true },
        { title: '作业', dataIndex: 'title' },
        { title: '教师', dataIndex: 'teacherName', width: 100 },
        { title: '布置时间', key: 'assign', width: 170 },
        { title: '截止时间', key: 'deadline', width: 170 },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '提交次数', dataIndex: 'attemptCount', width: 90, align: 'center' },
        { title: '最好成绩', key: 'best', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 110, align: 'center' },
      ]"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'assign'">
          {{ fmtDate(record.startTime || record.createTime) }}
        </template>
        <template v-else-if="column.key === 'deadline'">
          {{ fmtDate(record.deadline) }}
          <a-tag
            v-if="!record.submitted && !Number.isNaN(daysLeft(record.deadline)) && daysLeft(record.deadline) < 3"
            color="red"
            class="ml-1"
          >
            {{ daysLeft(record.deadline) >= 0 ? `剩${daysLeft(record.deadline)}天` : '已截止' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'st'">
          <a-tag v-if="!record.submitted" color="warning">未提交</a-tag>
          <a-tag v-else-if="record.reviewed" color="success">已批阅</a-tag>
          <a-tag v-else color="processing">已提交</a-tag>
        </template>
        <template v-else-if="column.key === 'best'">
          <span :class="Number(record.bestScore) >= 60 ? 'text-green-600' : 'text-red-500'">
            {{ record.bestScore ?? '-' }}
          </span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button size="small" type="primary" ghost @click="openSubmit(record)">
            {{ record.submitted ? '再次提交' : '去提交' }}
          </a-button>
        </template>
      </template>
    </a-table>

    <HomeworkSubmitDrawer v-model:open="open" :homework="hw" @submitted="load" />
  </Page>
</template>
