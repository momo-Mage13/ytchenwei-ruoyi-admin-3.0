<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PlanAPI } from '#/api/edu/plan';
import { StudyPlanAPI } from '#/api/edu/studyPlan';

const courses = ref<any[]>([]);
const rows = ref<StudyPlanAPI.Plan[]>([]);
const loading = ref(false);
const statusFilter = ref<number | undefined>();

onMounted(async () => {
  const plans = await PlanAPI.myPlans().catch(() => []);
  const map = new Map<string, any>();
  (plans || []).forEach((p: any) => {
    if (p.courseId && !map.has(String(p.courseId))) {
      map.set(String(p.courseId), { courseName: p.courseName || p.title, id: p.courseId });
    }
  });
  courses.value = [...map.values()];
  await load();
});

async function load() {
  loading.value = true;
  try {
    const res = await StudyPlanAPI.getMy({ pageNum: 1, pageSize: 100, status: statusFilter.value });
    rows.value = res.rows || [];
  } finally {
    loading.value = false;
  }
}

const open = ref(false);
const editing = ref<StudyPlanAPI.Plan>({ title: '' });

function openEdit(row?: StudyPlanAPI.Plan) {
  editing.value = row ? { ...row } : { status: 0, title: '' };
  open.value = true;
}

async function save() {
  await StudyPlanAPI.save(editing.value);
  open.value = false;
  await load();
}

async function toggle(row: StudyPlanAPI.Plan, status: number) {
  await StudyPlanAPI.changeStatus(row.id!, status);
  await load();
}

async function removePlan(row: StudyPlanAPI.Plan) {
  await StudyPlanAPI.remove([row.id!]);
  await load();
}

// 阶段复盘
const reviewOpen = ref(false);
const current = ref<StudyPlanAPI.Plan>({ title: '' });
const reviews = ref<StudyPlanAPI.PlanReview[]>([]);
const reviewForm = reactive({ achievement: '', nextFocus: '', periodLabel: '', summary: '' });

async function openReviews(row: StudyPlanAPI.Plan) {
  current.value = row;
  reviews.value = (await StudyPlanAPI.getReviews(row.id!)) || [];
  reviewOpen.value = true;
}

async function submitReview() {
  await StudyPlanAPI.addReview({ ...reviewForm, planId: current.value.id! });
  reviewForm.periodLabel = '';
  reviewForm.summary = '';
  reviewForm.achievement = '';
  reviewForm.nextFocus = '';
  reviews.value = (await StudyPlanAPI.getReviews(current.value.id!)) || [];
  await load();
}

const STATUS = { 0: '进行中', 1: '已完成', 2: '已搁置' } as Record<number, string>;
const STATUS_COLOR = { 0: 'processing', 1: 'success', 2: 'default' } as Record<number, string>;
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <a-radio-group v-model:value="statusFilter" @change="load">
        <a-radio-button :value="undefined">全部</a-radio-button>
        <a-radio-button :value="0">进行中</a-radio-button>
        <a-radio-button :value="1">已完成</a-radio-button>
      </a-radio-group>
      <a-button type="primary" @click="openEdit()">新建计划</a-button>
    </div>

    <a-table
      :data-source="rows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="false"
      :columns="[
        { title: '计划', key: 'title' },
        { title: '周期', key: 'period', width: 200 },
        { title: '复盘', dataIndex: 'reviewCount', width: 70, align: 'center' },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 240, align: 'center' },
      ]"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'title'">
          <div class="font-medium">{{ record.title }}</div>
          <div class="truncate text-xs text-gray-400">{{ record.targetDesc }}</div>
        </template>
        <template v-else-if="column.key === 'period'">
          {{ record.planStart || '—' }} ~ {{ record.planEnd || '—' }}
        </template>
        <template v-else-if="column.key === 'st'">
          <a-tag :color="STATUS_COLOR[record.status!]">{{ STATUS[record.status!] }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openReviews(record)">阶段复盘</a-button>
          <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
          <a-button v-if="record.status === 0" type="link" size="small" @click="toggle(record, 1)">完成</a-button>
          <a-button v-if="record.status !== 2" type="link" size="small" @click="toggle(record, 2)">搁置</a-button>
          <a-popconfirm title="删除该计划及其复盘记录？" @confirm="removePlan(record)">
            <a-button type="link" size="small" danger>删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="学习计划" width="560px" @ok="save">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="editing.title" placeholder="计划标题，如：第 9-12 周刷完循环与数组专题" />
        <a-textarea v-model:value="editing.targetDesc" :rows="3" placeholder="目标说明：要达到什么程度、怎么检验" />
        <a-select
          v-model:value="editing.courseId"
          allow-clear
          placeholder="关联课程（可空，作为个人计划）"
          :options="courses.map((c) => ({ label: c.courseName, value: String(c.id) }))"
        />
        <div class="flex gap-2">
          <a-date-picker v-model:value="editing.planStart" style="flex: 1" placeholder="开始日" value-format="YYYY-MM-DD" />
          <a-date-picker v-model:value="editing.planEnd" style="flex: 1" placeholder="截止日" value-format="YYYY-MM-DD" />
        </div>
      </div>
    </a-modal>

    <a-drawer v-model:open="reviewOpen" :title="`阶段复盘 · ${current.title}`" width="min(600px, 92vw)">
      <div class="mb-3 rounded border border-dashed border-gray-200 p-3">
        <div class="mb-2 font-medium">记录一次阶段复盘</div>
        <div class="flex flex-col gap-2">
          <a-input v-model:value="reviewForm.periodLabel" placeholder="阶段标签，如：第 8 周" />
          <a-textarea v-model:value="reviewForm.summary" :rows="2" placeholder="这一阶段做了什么、感觉如何" />
          <a-textarea v-model:value="reviewForm.achievement" :rows="2" placeholder="完成情况：完成了哪些、没完成哪些" />
          <a-textarea v-model:value="reviewForm.nextFocus" :rows="2" placeholder="下一阶段重点" />
          <a-button type="primary" block @click="submitReview">保存复盘</a-button>
        </div>
      </div>
      <a-timeline>
        <a-timeline-item v-for="r in reviews" :key="r.id">
          <div class="font-medium">{{ r.periodLabel }}</div>
          <div class="text-xs text-gray-400">{{ r.reviewTime }}</div>
          <div class="mt-1 whitespace-pre-wrap text-sm">{{ r.summary }}</div>
          <div v-if="r.achievement" class="mt-1 text-sm text-gray-500">完成：{{ r.achievement }}</div>
          <div v-if="r.nextFocus" class="mt-1 text-sm text-blue-600">下一步：{{ r.nextFocus }}</div>
        </a-timeline-item>
      </a-timeline>
      <a-empty v-if="reviews.length === 0" description="还没有阶段复盘记录" />
    </a-drawer>
  </Page>
</template>
