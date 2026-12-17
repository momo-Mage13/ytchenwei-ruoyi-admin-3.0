<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Select } from 'ant-design-vue';

import { AttendanceAPI } from '#/api/edu/attendance';
import { PlanAPI } from '#/api/edu/plan';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<AttendanceAPI.Record[]>([]);
const loading = ref(false);

onMounted(async () => {
  const plans = await PlanAPI.myPlans();
  const map = new Map<string, any>();
  (plans || []).forEach((p: any) => {
    if (p.courseId && !map.has(String(p.courseId))) {
      map.set(String(p.courseId), { courseId: p.courseId, courseName: p.courseName || p.title });
    }
  });
  courses.value = [...map.values()];
  courseId.value = courses.value[0] ? String(courses.value[0]!.courseId) : undefined;
  await load();
});

async function load() {
  loading.value = true;
  try {
    rows.value = (await AttendanceAPI.my(courseId.value)) || [];
  } finally {
    loading.value = false;
  }
}

async function doCheckin() {
  await AttendanceAPI.checkin(courseId.value!);
  await load();
}

const STATUS_TEXT: Record<number, string> = {
  1: '出勤',
  2: '迟到',
  3: '请假',
  4: '旷课',
  5: '未记录',
};

const attendRate = computed(() => {
  if (rows.value.length === 0) return 0;
  const ok = rows.value.filter((r) => r.status === 1 || r.status === 2).length;
  return Math.round((ok * 1000) / rows.value.length) / 10;
});
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.courseName || c.courseId, value: String(c.courseId) }))"
        @change="load"
      />
      <a-button type="primary" @click="doCheckin">今日签到</a-button>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3">
      <a-card size="small">
        <a-statistic title="出勤率" :value="attendRate" suffix="%" :precision="1" />
      </a-card>
      <a-card size="small">
        <a-statistic title="出勤次数" :value="rows.filter((r) => r.status === 1).length" suffix="次" />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="缺勤次数"
          :value="rows.filter((r) => r.status === 4).length"
          suffix="次"
          :value-style="{ color: '#cf1322' }"
        />
      </a-card>
    </div>

    <a-card size="small" title="我的出勤记录">
      <a-table
        :data-source="rows"
        :loading="loading"
        row-key="id"
        size="middle"
        :pagination="false"
        :columns="[
          { title: '日期', dataIndex: 'attendDate', width: 140 },
          { title: '状态', key: 'st', width: 120, align: 'center' },
          { title: '备注', dataIndex: 'remark' },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'st'">
            <a-tag :color="record.status === 1 ? 'success' : record.status === 4 ? 'error' : 'default'">
              {{ STATUS_TEXT[record.status] || '未知' }}
            </a-tag>
          </template>
        </template>
      </a-table>
    </a-card>
  </Page>
</template>
