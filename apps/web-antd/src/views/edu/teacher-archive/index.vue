<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { Select } from 'ant-design-vue';

import { AnalyticsAPI } from '#/api/edu/analytics';
import { GradebookAPI } from '#/api/edu/gradebook';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const students = ref<any[]>([]);
const userId = ref<string | undefined>();
const archive = ref<any>({});
const loading = ref(false);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await loadStudents();
  }
});

async function loadStudents() {
  if (!courseId.value) return;
  const gb = await GradebookAPI.view(courseId.value);
  students.value = gb.rows || [];
  userId.value = students.value[0] ? String(students.value[0]!.userId) : undefined;
  if (userId.value) await load();
}

async function load() {
  if (!userId.value) return;
  loading.value = true;
  try {
    archive.value = await AnalyticsAPI.studentArchive(userId.value);
  } finally {
    loading.value = false;
  }
}

watch(courseId, () => loadStudents());
watch(userId, () => load());

function fmtTime(value?: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-';
}

const BIZ_TEXT: Record<string, string> = {
  '1': '诊断',
  '2': '作业',
  '3': '练习',
  '4': '实训',
};
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 220px"
        placeholder="选择课程"
      />
      <span class="font-medium">学生：</span>
      <Select
        v-model:value="userId"
        :options="students.map((s) => ({ label: s.name || s.studentName, value: String(s.userId) }))"
        style="width: 180px"
        placeholder="选择学生"
      />
    </div>

    <a-spin :spinning="loading">
      <!-- 基本档案 -->
      <a-card size="small" class="mb-4">
        <a-descriptions :column="4" size="small">
          <a-descriptions-item label="姓名">{{ archive.basic?.name || '-' }}</a-descriptions-item>
          <a-descriptions-item label="学号">
            {{ archive.basic?.studentNo || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="班级">
            {{ archive.basic?.clazz || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="专业">
            {{ archive.basic?.major || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="在修课程">{{ archive.courseCount ?? 0 }} 门</a-descriptions-item>
        </a-descriptions>
      </a-card>

      <!-- 复盘与待办 -->
      <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <a-card size="small">
          <a-statistic title="待补强记录" :value="archive.reviewPending ?? 0" suffix="条" />
        </a-card>
        <a-card size="small">
          <a-statistic
            title="已掌握记录"
            :value="archive.reviewMastered ?? 0"
            suffix="条"
            :value-style="{ color: '#389e0d' }"
          />
        </a-card>
        <a-card size="small">
          <a-statistic
            title="待完成待办"
            :value="archive.todoPending ?? 0"
            suffix="项"
            :value-style="{ color: '#fa8c16' }"
          />
        </a-card>
        <a-card size="small">
          <a-statistic title="已完成待办" :value="archive.todoFinished ?? 0" suffix="项" />
        </a-card>
      </div>

      <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <a-card size="small" title="各课程表现">
          <a-table
            :data-source="archive.courses || []"
            row-key="courseId"
            size="small"
            :pagination="false"
            :columns="[
              { title: '课程', dataIndex: 'courseName', ellipsis: true },
              { title: '提交', dataIndex: 'submissionCount', width: 70, align: 'center' },
              { title: '平均分', key: 'avg', width: 80, align: 'center' },
              { title: '状态', key: 'pass', width: 80, align: 'center' },
              { title: '最近提交', key: 'last', width: 150 },
            ]"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'avg'">
                {{ record.avgScore === null ? '-' : Number(record.avgScore).toFixed(1) }}
              </template>
              <template v-else-if="column.key === 'pass'">
                <a-tag v-if="record.passed" color="success">及格</a-tag>
                <a-tag v-else color="warning">未及格</a-tag>
              </template>
              <template v-else-if="column.key === 'last'">
                {{ fmtTime(record.lastSubmitTime) }}
              </template>
            </template>
          </a-table>
        </a-card>

        <a-card size="small" title="薄弱知识点">
          <div v-if="(archive.weakPoints || []).length === 0" class="text-gray-400">
            暂无作答数据
          </div>
          <div v-else class="flex flex-col gap-2">
            <div v-for="wp in archive.weakPoints" :key="wp.courseId + '-' + wp.name" class="flex items-center gap-2">
              <a-tag color="orange">{{ wp.name }}</a-tag>
              <span class="text-xs text-gray-400">掌握度 {{ wp.mastery }}</span>
              <a-progress
                class="flex-1"
                :percent="Number(wp.mastery)"
                size="small"
                :show-info="false"
                stroke-color="#ff7a45"
              />
            </div>
          </div>
        </a-card>
      </div>

      <a-card size="small" title="最近动态">
        <a-table
          :data-source="archive.recentSubmissions || []"
          row-key="submitTime"
          size="small"
          :pagination="false"
          :columns="[
            { title: '类型', key: 'biz', width: 90, align: 'center' },
            { title: '得分', key: 'score', width: 100, align: 'center' },
            { title: '时间', key: 'time', width: 170 },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'biz'">
              {{ BIZ_TEXT[String(record.bizType)] || '其他' }}
            </template>
            <template v-else-if="column.key === 'score'">
              {{ record.objectiveScore ?? record.finalScore ?? '-' }}
            </template>
            <template v-else-if="column.key === 'time'">
              {{ fmtTime(record.submitTime) }}
            </template>
          </template>
        </a-table>
      </a-card>
    </a-spin>
  </Page>
</template>
