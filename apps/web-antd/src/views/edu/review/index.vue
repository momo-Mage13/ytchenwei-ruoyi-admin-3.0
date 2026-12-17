<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Select } from 'ant-design-vue';

import { HomeworkAPI } from '#/api/edu/homework';
import { TeachingAPI } from '#/api/teaching';
import { TrainingAPI } from '#/api/edu/training';

import AttachmentList from '../components/AttachmentList.vue';
import { formatDateTime } from '../components/format';
import { parseJudgeCases } from '../components/judge';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const activeTab = ref('homework');

// 活动目录
const homeworks = ref<any[]>([]);
const trainings = ref<any[]>([]);
const stages = ref<any[]>([]);
const activityId = ref<string | undefined>();
const stageId = ref<string | undefined>();

// 提交列表
const submissions = ref<any[]>([]);
const total = ref(0);
const pageNum = ref(1);
const pageSize = ref(10);
const loading = ref(false);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await loadActivities();
  }
});

async function loadActivities() {
  if (!courseId.value) return;
  activityId.value = undefined;
  stageId.value = undefined;
  submissions.value = [];
  if (activeTab.value === 'homework') {
    const page = await HomeworkAPI.getList({
      pageNum: 1,
      pageSize: 100,
      courseId: courseId.value,
      status: 1,
    });
    homeworks.value = (page.rows || []).filter((h: any) => h.status === 1);
  } else {
    const page = await TrainingAPI.getList({
      pageNum: 1,
      pageSize: 100,
      courseId: courseId.value,
    });
    trainings.value = (page.rows || []).filter((t: any) => t.status === 1);
    stages.value = [];
  }
}

async function onTrainingChange() {
  stageId.value = undefined;
  submissions.value = [];
  if (!activityId.value) return;
  stages.value = await TrainingAPI.stages(activityId.value);
}

async function loadSubmissions() {
  if (activeTab.value === 'homework' && !activityId.value) return;
  if (activeTab.value === 'training' && (!activityId.value || !stageId.value)) return;
  loading.value = true;
  try {
    const params = { pageNum: pageNum.value, pageSize: pageSize.value };
    let result: any;
    if (activeTab.value === 'homework') {
      result = await HomeworkAPI.submissions(activityId.value!, params);
    } else {
      result = await TrainingAPI.submissions(activityId.value!, { ...params, stageId: stageId.value });
    }
    submissions.value = result.rows || [];
    total.value = result.total || 0;
  } finally {
    loading.value = false;
  }
}

function judgeCases(sub: any) {
  return parseJudgeCases(sub?.judgeJson);
}

// ===== 批阅抽屉 =====
const detailOpen = ref(false);
const detail = ref<any>({});
const reviewForm = reactive<any>({});
const reviewing = ref(false);

function openDetail(row: any) {
  detail.value = row;
  reviewForm.score = row.teacherScore ?? row.finalScore ?? row.objectiveScore ?? 0;
  reviewForm.comment = row.teacherComment || '';
  detailOpen.value = true;
}

async function submitReview() {
  if (reviewForm.score === undefined || reviewForm.score < 0 || reviewForm.score > 100) {
    message.warning('请填写0-100的教师分');
    return;
  }
  reviewing.value = true;
  try {
    const api = activeTab.value === 'homework' ? HomeworkAPI : TrainingAPI;
    await api.review({
      submissionId: detail.value.id,
      score: reviewForm.score,
      comment: reviewForm.comment,
    });
    message.success('批阅完成');
    detailOpen.value = false;
    await loadSubmissions();
  } finally {
    reviewing.value = false;
  }
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 220px"
        @change="loadActivities()"
      />
      <a-radio-group v-model:value="activeTab" @change="loadActivities()">
        <a-radio-button value="homework">作业批阅</a-radio-button>
        <a-radio-button value="training">实训复核</a-radio-button>
      </a-radio-group>
      <template v-if="activeTab === 'homework'">
        <span class="font-medium">作业：</span>
        <Select
          v-model:value="activityId"
          :options="homeworks.map((h) => ({ label: h.title, value: String(h.id) }))"
          style="width: 240px"
          placeholder="选择作业"
          @change="loadSubmissions()"
        />
      </template>
      <template v-else>
        <span class="font-medium">实训：</span>
        <Select
          v-model:value="activityId"
          :options="trainings.map((t) => ({ label: t.name, value: String(t.id) }))"
          style="width: 200px"
          placeholder="选择实训"
          @change="onTrainingChange()"
        />
        <span class="font-medium">关卡：</span>
        <Select
          v-model:value="stageId"
          :options="stages.map((s) => ({ label: s.name, value: String(s.id) }))"
          style="width: 200px"
          placeholder="选择关卡"
          @change="loadSubmissions()"
        />
      </template>
    </div>

    <a-table
      :data-source="submissions"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="{
        current: pageNum,
        pageSize: pageSize,
        total: total,
        showSizeChanger: true,
        onChange: (p: number, s: number) => { pageNum = p; pageSize = s; loadSubmissions(); },
      }"
      :columns="[
        { title: '学生', dataIndex: 'userName', width: 110 },
        { title: '附件', key: 'atts', width: 170 },
        { title: '客观分', dataIndex: 'objectiveScore', width: 85, align: 'center' },
        { title: 'AI分', dataIndex: 'aiScore', width: 85, align: 'center' },
        { title: '综合分', dataIndex: 'finalScore', width: 85, align: 'center' },
        { title: '教师分', dataIndex: 'teacherScore', width: 85, align: 'center' },
        {
          title: '批阅状态',
          dataIndex: 'status',
          width: 100,
          align: 'center',
        },
        { title: '提交时间', key: 'submitTime', width: 170 },
        { title: '操作', key: 'action', width: 100 },
      ]"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="record.status === 2 ? 'success' : 'processing'">
            {{ record.status === 2 ? '已复核' : '待复核' }}
          </a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'userName'">
          {{ record.userName }}
        </template>
        <template v-else-if="column.key === 'atts'">
          <AttachmentList v-if="record.attachmentIds" :ids="record.attachmentIds" />
          <span v-else class="text-gray-400">-</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a @click="openDetail(record)">批阅</a>
        </template>
        <template v-else-if="column.key === 'submitTime'">
          {{ formatDateTime(record.submitTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'objectiveScore'">
          {{ record.objectiveScore ?? '-' }}
        </template>
      </template>
    </a-table>

    <!-- 批阅详情 -->
    <a-drawer v-model:open="detailOpen" title="提交详情与批阅" width="720px">
      <div class="space-y-4">
        <a-descriptions :column="4" size="small" bordered>
          <a-descriptions-item label="学生">{{ detail.userName }}</a-descriptions-item>
          <a-descriptions-item label="客观分">{{ detail.objectiveScore ?? '-' }}</a-descriptions-item>
          <a-descriptions-item label="AI评分">{{ detail.aiScore ?? '-' }}</a-descriptions-item>
          <a-descriptions-item label="综合分">{{ detail.finalScore ?? '-' }}</a-descriptions-item>
        </a-descriptions>

        <div v-if="detail.attachmentIds">
          <div class="mb-1 font-medium">学生提交附件（源码包/文档/截图）</div>
          <AttachmentList :ids="detail.attachmentIds" />
        </div>

        <div>
          <div class="mb-1 font-medium">学生代码</div>
          <pre class="max-h-72 overflow-auto rounded bg-gray-100 p-3 font-mono text-xs dark:bg-gray-800">{{ detail.code }}</pre>
        </div>

        <div v-if="detail.compileLog">
          <div class="mb-1 font-medium">编译日志</div>
          <pre class="max-h-40 overflow-auto rounded bg-gray-100 p-3 font-mono text-xs whitespace-pre-wrap dark:bg-gray-800">{{ detail.compileLog }}</pre>
        </div>

        <div v-if="judgeCases(detail).length">
          <div class="mb-1 font-medium">用例运行结果</div>
          <a-table
            :data-source="judgeCases(detail)"
            row-key="name"
            size="small"
            :pagination="false"
            :columns="[
              { title: '用例', dataIndex: 'name' },
              { title: '结果', dataIndex: 'passed', width: 90, customRender: undefined },
              { title: '输出摘录', dataIndex: 'stdoutExcerpt', ellipsis: true },
            ]"
          >
            <template #bodyCell="{ column: col, record: rec }">
              <template v-if="col.dataIndex === 'passed'">
                <a-tag :color="rec.passed ? 'success' : 'error'">
                  {{ rec.passed ? '通过' : rec.timedOut ? '超时' : '未通过' }}
                </a-tag>
              </template>
            </template>
          </a-table>
        </div>

        <div v-if="detail.aiComment">
          <div class="mb-1 font-medium">AI评语</div>
          <div class="rounded border p-3 text-sm">{{ detail.aiComment }}</div>
        </div>

        <div class="rounded border border-blue-300 bg-blue-50 p-4 dark:bg-opacity-10">
          <div class="mb-2 font-medium">教师评分（覆盖综合分）</div>
          <div class="flex items-start gap-4">
            <a-form-item label="教师分" class="!mb-0">
              <a-input-number v-model:value="reviewForm.score" :min="0" :max="100" />
            </a-form-item>
            <a-form-item label="评语" class="!mb-0 flex-1">
              <a-textarea v-model:value="reviewForm.comment" :rows="2" class="w-80" />
            </a-form-item>
          </div>
          <a-button
            class="mt-3"
            type="primary"
            :loading="reviewing"
            v-access:code="['education:homework:review']"
            @click="submitReview"
          >
            提交批阅
          </a-button>
        </div>
      </div>
    </a-drawer>
  </Page>
</template>
