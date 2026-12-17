<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { Select } from 'ant-design-vue';
import dayjs, { type Dayjs } from 'dayjs';

import { AttendanceAPI } from '#/api/edu/attendance';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const date = ref<Dayjs>(dayjs());
const rows = ref<AttendanceAPI.Record[]>([]);
const stats = ref<any>({});
const loading = ref(false);

const STATUS_OPTIONS = [
  { label: '出勤', value: 1 },
  { label: '迟到', value: 2 },
  { label: '请假', value: 3 },
  { label: '旷课', value: 4 },
  { label: '未记录', value: 5 },
];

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
    const [list, st] = await Promise.all([
      AttendanceAPI.list(courseId.value, date.value.format('YYYY-MM-DD')),
      AttendanceAPI.stats(courseId.value),
    ]);
    rows.value = list || [];
    stats.value = st || {};
  } finally {
    loading.value = false;
  }
}

async function launch() {
  await AttendanceAPI.launch(courseId.value!, date.value.format('YYYY-MM-DD'));
  await load();
}

async function saveStatus(row: AttendanceAPI.Record) {
  await AttendanceAPI.updateStatus(row.id, row.status, row.remark);
  await load();
}

watch([courseId, date], () => load());
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 220px"
      />
      <a-date-picker v-model:value="date" :allow-clear="false" />
      <a-button type="primary" @click="launch">发起当日考勤</a-button>
    </div>

    <div class="mb-4 grid grid-cols-3 gap-4 md:grid-cols-5">
      <a-card size="small">
        <a-statistic title="学生数" :value="stats.studentCount ?? 0" suffix="人" />
      </a-card>
      <a-card size="small">
        <a-statistic title="出勤率" :value="stats.attendRate ?? 0" suffix="%" :precision="1" />
      </a-card>
      <a-card size="small">
        <a-statistic title="出勤" :value="stats.byStatus?.normal ?? 0" />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="迟到"
          :value="stats.byStatus?.late ?? 0"
          :value-style="{ color: '#fa8c16' }"
        />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="旷课"
          :value="stats.byStatus?.absent ?? 0"
          :value-style="{ color: '#cf1322' }"
        />
      </a-card>
    </div>

    <a-card size="small" :title="`考勤名单（${date.format('YYYY-MM-DD')}）`">
      <a-empty v-if="rows.length === 0" description="尚未发起当日考勤" />
      <a-table
        v-else
        :data-source="rows"
        :loading="loading"
        row-key="id"
        size="middle"
        :pagination="false"
        :columns="[
          { title: '姓名', dataIndex: 'studentName', width: 120 },
          { title: '学号', dataIndex: 'studentNo', width: 140 },
          { title: '班级', dataIndex: 'clazz', width: 140 },
          { title: '状态', key: 'st', width: 140 },
          { title: '备注', key: 'rm' },
          { title: '操作', key: 'action', width: 90, align: 'center' },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'st'">
            <a-select
              v-model:value="record.status"
              size="small"
              style="width: 110px"
              :options="STATUS_OPTIONS"
            />
          </template>
          <template v-else-if="column.key === 'rm'">
            <a-input v-model:value="record.remark" size="small" placeholder="备注" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="saveStatus(record)">保存</a-button>
          </template>
        </template>
      </a-table>
    </a-card>
  </Page>
</template>
