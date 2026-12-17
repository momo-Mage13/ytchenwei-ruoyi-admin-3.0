<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { PlanAPI } from '#/api/edu/plan';
import { ProjectAPI } from '#/api/edu/project';
import { TeachingAPI } from '#/api/teaching';

const isTeacher = ref(false);
const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const rows = ref<ProjectAPI.Project[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);

onMounted(async () => {
  const teacherPage = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 }).catch(() => null);
  if ((teacherPage?.rows || []).length > 0) {
    isTeacher.value = true;
    courses.value = teacherPage!.rows;
  } else {
    const plans = await PlanAPI.myPlans().catch(() => []);
    const map = new Map<string, any>();
    (plans || []).forEach((p: any) => {
      if (p.courseId && !map.has(String(p.courseId))) {
        map.set(String(p.courseId), { courseName: p.courseName || p.title, id: p.courseId });
      }
    });
    courses.value = [...map.values()];
  }
  courseId.value = courses.value[0] ? String(courses.value[0]!.id) : undefined;
  await load();
});

async function load() {
  loading.value = true;
  try {
    const res = await ProjectAPI.getList({ ...query, courseId: courseId.value });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

const open = ref(false);
const editing = ref<ProjectAPI.Project>({ courseId: '', name: '' });

function openEdit(row?: ProjectAPI.Project) {
  editing.value = row ? { ...row } : { courseId: courseId.value!, status: 0, name: '' };
  open.value = true;
}

async function save() {
  await ProjectAPI.save(editing.value);
  open.value = false;
  await load();
}

async function doJoin(row: ProjectAPI.Project) {
  await ProjectAPI.join(row.id!);
  await load();
}

async function doLeave(row: ProjectAPI.Project) {
  await ProjectAPI.leave(row.id!);
  await load();
}

// 详情抽屉：成员 + 成果 + 我的分工
const detailOpen = ref(false);
const detail = ref<any>({});
const contribution = ref('');

async function openDetail(row: ProjectAPI.Project) {
  detail.value = await ProjectAPI.getDetail(row.id!);
  contribution.value = detail.value.myContribution || '';
  detailOpen.value = true;
}

async function saveContribution() {
  await ProjectAPI.updateContribution(detail.value.id, contribution.value);
  detail.value = await ProjectAPI.getDetail(detail.value.id);
}

// 上传成果
const delOpen = ref(false);
const delForm = reactive({ deliverableType: 'work', description: '', title: '', visibility: 0 });

async function submitDeliverable() {
  await ProjectAPI.addDeliverable({ ...delForm, projectId: detail.value.id });
  delOpen.value = false;
  delForm.title = '';
  delForm.description = '';
  detail.value = await ProjectAPI.getDetail(detail.value.id);
  await load();
}

const STATUS = { 0: '招募中', 1: '进行中', 2: '已结项' } as Record<number, string>;
const STATUS_COLOR = { 0: 'processing', 1: 'success', 2: 'default' } as Record<number, string>;
const TYPE_TEXT: Record<string, string> = { code: '代码', report: '报告', work: '作品' };
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <a-select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.courseName || c.title, value: String(c.id) }))"
        @change="load"
      />
      <a-button v-if="isTeacher" type="primary" @click="openEdit()">发布项目</a-button>
    </div>

    <a-table
      :data-source="rows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="{
        current: query.pageNum,
        pageSize: query.pageSize,
        total,
        showSizeChanger: true,
      }"
      :columns="[
        { title: '项目', key: 'name' },
        { title: '成员', dataIndex: 'memberCount', width: 70, align: 'center' },
        { title: '成果', dataIndex: 'deliverableCount', width: 70, align: 'center' },
        { title: '截止时间', dataIndex: 'deadline', width: 170 },
        { title: '状态', key: 'st', width: 90, align: 'center' },
        { title: '我的角色', key: 'role', width: 90, align: 'center' },
        { title: '操作', key: 'action', width: 200, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <div class="font-medium">{{ record.name }}</div>
          <div class="truncate text-xs text-gray-400">{{ record.requirement }}</div>
        </template>
        <template v-else-if="column.key === 'st'">
          <a-tag :color="STATUS_COLOR[record.status!]">{{ STATUS[record.status!] }}</a-tag>
        </template>
        <template v-else-if="column.key === 'role'">
          <a-tag v-if="record.myRole === 'leader'" color="gold">组长</a-tag>
          <a-tag v-else-if="record.joined">成员</a-tag>
          <span v-else class="text-gray-300">—</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
          <template v-if="!isTeacher">
            <a-button v-if="!record.joined && record.status === 0" type="link" size="small" @click="doJoin(record)">加入</a-button>
            <a-popconfirm v-if="record.joined" title="确定退出团队？" @confirm="doLeave(record)">
              <a-button type="link" size="small" danger>退出</a-button>
            </a-popconfirm>
          </template>
          <a-button v-if="isTeacher" type="link" size="small" @click="openEdit(record)">编辑</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="发布课程项目" width="560px" @ok="save">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="editing.name" placeholder="项目名称" />
        <a-textarea v-model:value="editing.description" :rows="2" placeholder="项目说明" />
        <a-textarea v-model:value="editing.requirement" :rows="3" placeholder="任务要求与验收标准" />
        <div class="flex gap-2">
          <a-date-picker v-model:value="editing.startTime" show-time style="flex: 1" placeholder="开始" value-format="YYYY-MM-DD HH:mm:ss" />
          <a-date-picker v-model:value="editing.deadline" show-time style="flex: 1" placeholder="截止" value-format="YYYY-MM-DD HH:mm:ss" />
        </div>
      </div>
    </a-modal>

    <a-drawer v-model:open="detailOpen" :title="detail.name" width="min(640px, 94vw)">
      <a-descriptions :column="2" size="small" class="mb-3">
        <a-descriptions-item label="状态">{{ STATUS[detail.status] }}</a-descriptions-item>
        <a-descriptions-item label="截止">{{ detail.deadline || '无' }}</a-descriptions-item>
        <a-descriptions-item label="要求" :span="2">{{ detail.requirement || '—' }}</a-descriptions-item>
      </a-descriptions>

      <a-divider orientation="left" plain>团队成员（{{ (detail.members || []).length }}）</a-divider>
      <div class="flex flex-col gap-2">
        <div v-for="m in detail.members || []" :key="m.id" class="rounded bg-gray-50 p-2 text-sm">
          <span class="font-medium">{{ m.studentName }}</span>
          <a-tag v-if="m.role === 'leader'" color="gold" class="ml-1">组长</a-tag>
          <span class="ml-2 text-gray-500">{{ m.contributionDesc || '未填写分工' }}</span>
        </div>
      </div>

      <template v-if="!isTeacher && detail.joined">
        <a-divider orientation="left" plain>我的分工</a-divider>
        <div class="flex gap-2">
          <a-input v-model:value="contribution" placeholder="填写你负责的部分与贡献" />
          <a-button @click="saveContribution">保存</a-button>
        </div>
      </template>

      <a-divider orientation="left" plain>
        项目成果（{{ (detail.deliverables || []).length }}）
      </a-divider>
      <div class="flex flex-col gap-2">
        <div v-for="d in detail.deliverables || []" :key="d.id" class="rounded border border-gray-100 p-2 text-sm">
          <div class="flex items-center justify-between">
            <span class="font-medium">{{ d.title }}</span>
            <a-tag>{{ TYPE_TEXT[d.deliverableType] || d.deliverableType }}</a-tag>
          </div>
          <div class="text-xs text-gray-400">{{ d.studentName }} · {{ d.createTime }}</div>
          <div v-if="d.description" class="mt-1 text-gray-500">{{ d.description }}</div>
        </div>
      </div>
      <a-button v-if="!isTeacher && detail.joined" class="mt-2" block @click="delOpen = true">上传成果</a-button>
    </a-drawer>

    <a-modal v-model:open="delOpen" title="上传项目成果" width="520px" @ok="submitDeliverable">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="delForm.title" placeholder="成果标题" />
        <a-select
          v-model:value="delForm.deliverableType"
          :options="[
            { label: '作品', value: 'work' },
            { label: '报告', value: 'report' },
            { label: '代码', value: 'code' },
          ]"
        />
        <a-textarea v-model:value="delForm.description" :rows="3" placeholder="成果说明：做了什么、如何运行、亮点" />
        <a-radio-group v-model:value="delForm.visibility">
          <a-radio :value="0">仅课程内可见</a-radio>
          <a-radio :value="1">公开到作品集</a-radio>
        </a-radio-group>
      </div>
    </a-modal>
  </Page>
</template>
