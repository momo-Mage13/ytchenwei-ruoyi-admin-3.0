<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';

import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Popconfirm, Select, Space } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { JudgeCaseAPI } from '#/api/edu/judgeCase';
import { HomeworkAPI } from '#/api/edu/homework';
import { TeachingAPI } from '#/api/teaching';

import AttachmentUpload from '../components/AttachmentUpload.vue';
import { formatDateTime } from '../components/format';
import { LANGUAGE_OPTIONS, languageLabel } from '../components/languages';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await tableApi.query();
  }
});

const gridOptions: VxeGridProps = {
  columns: [
    { title: '作业标题', field: 'title', minWidth: 200 },
    {
      title: '语言',
      field: 'language',
      width: 70,
      align: 'center',
      formatter: ({ cellValue }) => languageLabel(cellValue),
    },
    { title: '开始时间', field: 'startTime', width: 160, formatter: ({ cellValue }) => formatDateTime(cellValue) },
    { title: '截止时间', field: 'deadline', width: 160, formatter: ({ cellValue }) => formatDateTime(cellValue) },
    {
      title: '状态',
      field: 'status',
      width: 90,
      align: 'center',
      slots: { default: 'status' },
    },
    { title: '创建时间', field: 'createTime', width: 160, formatter: ({ cellValue }) => formatDateTime(cellValue) },
    { title: '操作', field: 'action', fixed: 'right', width: 240, slots: { default: 'action' } },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: {},
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        return await HomeworkAPI.getList({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          courseId: courseId.value,
        });
      },
    },
  },
  rowConfig: { keyField: 'id' },
  id: 'edu-homework-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({ gridOptions });

// ===== 作业编辑 =====
const editOpen = ref(false);
const saving = ref(false);
const form = reactive<any>({});

function handleAdd() {
  if (!courseId.value) {
    message.warning('请先选择课程');
    return;
  }
  Object.assign(form, {
    id: undefined,
    courseId: courseId.value,
    title: '',
    description: '',
    language: 'c',
    startTime: undefined,
    deadline: undefined,
    status: 0,
    attachmentIds: '',
  });
  editOpen.value = true;
}

async function handleEdit(row: any) {
  const detail = await HomeworkAPI.getDetail(row.id);
  Object.assign(form, {
    ...detail,
    language: detail.language || 'c',
    attachmentIds: detail.attachmentIds || '',
  });
  editOpen.value = true;
}

async function handleSave() {
  if (!form.title) {
    message.warning('请填写作业标题');
    return;
  }
  saving.value = true;
  try {
    await HomeworkAPI.save({ ...form });
    message.success('保存成功');
    editOpen.value = false;
    await tableApi.query();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: any) {
  await HomeworkAPI.remove([row.id]);
  await tableApi.query();
}

async function handlePublish(row: any) {
  await HomeworkAPI.publish(row.id);
  message.success('已发布，学生端可见');
  await tableApi.query();
}

// ===== 作业用例 =====
const caseOpen = ref(false);
const caseHomework = ref<any>(null);
const cases = ref<any[]>([]);
const caseForm = reactive<any>({});
const caseFormVisible = ref(false);

async function handleCases(row: any) {
  caseHomework.value = row;
  caseOpen.value = true;
  cases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_HOMEWORK, row.id);
}

function handleCaseAdd() {
  caseFormVisible.value = true;
  Object.assign(caseForm, {
    id: undefined,
    bizType: JudgeCaseAPI.BIZ_HOMEWORK,
    bizId: caseHomework.value.id,
    name: `用例${cases.value.length + 1}`,
    inputText: '',
    expectedOutput: '',
    scoreWeight: 1,
    sortOrder: cases.value.length + 1,
  });
}

async function handleCaseSave() {
  await JudgeCaseAPI.save({ ...caseForm });
  message.success('已保存');
  caseFormVisible.value = false;
  cases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_HOMEWORK, caseHomework.value.id);
}

async function handleCaseEdit(row: any) {
  caseFormVisible.value = true;
  Object.assign(caseForm, row);
}

async function handleCaseDelete(row: any) {
  await JudgeCaseAPI.remove([row.id]);
  cases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_HOMEWORK, caseHomework.value.id);
}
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
        @change="tableApi.query()"
      />
    </div>
    <BasicTable table-title="编程作业列表">
      <template #toolbar-tools>
        <Space>
          <a-button
            type="primary"
            v-access:code="['education:homework:add']"
            @click="handleAdd"
          >
            新增作业
          </a-button>
        </Space>
      </template>
      <template #status="{ row }">
        <a-tag :color="row.status === 1 ? 'success' : 'default'">
          {{ row.status === 1 ? '已发布' : '草稿' }}
        </a-tag>
      </template>
      <template #action="{ row }">
        <Space>
          <ghost-button
            v-access:code="['education:homework:edit']"
            @click.stop="handleCases(row)"
          >
            用例
          </ghost-button>
          <ghost-button
            v-if="row.status !== 1"
            v-access:code="['education:homework:publish']"
            @click.stop="handlePublish(row)"
          >
            发布
          </ghost-button>
          <ghost-button
            v-access:code="['education:homework:edit']"
            @click.stop="handleEdit(row)"
          >
            编辑
          </ghost-button>
          <Popconfirm title="确认删除？" @confirm="handleDelete(row)">
            <ghost-button
              danger
              v-access:code="['education:homework:remove']"
              @click.stop=""
            >
              删除
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>

    <!-- 作业编辑 -->
    <a-modal
      v-model:open="editOpen"
      :title="form.id ? '编辑作业' : '新增作业'"
      width="680px"
      :confirm-loading="saving"
      @ok="handleSave"
    >
      <a-form layout="vertical">
        <a-form-item label="作业标题" required>
          <a-input v-model:value="form.title" placeholder="如：实验一 分支结构编程" />
        </a-form-item>
        <a-form-item label="编程语言">
          <a-select
            v-model:value="form.language"
            :options="[...LANGUAGE_OPTIONS]"
            style="width: 200px"
          />
        </a-form-item>
        <a-form-item label="作业要求">
          <a-textarea
            v-model:value="form.description"
            :rows="5"
            placeholder="作业描述、输入输出要求、评分说明等"
          />
        </a-form-item>
        <a-form-item label="要求附件">
          <AttachmentUpload
            v-model="form.attachmentIds"
            hint="可上传详细的作业要求Word/PDF文档等，学生端可下载查看（单文件≤50MB）"
          />
        </a-form-item>
        <div class="grid grid-cols-2 gap-4">
          <a-form-item label="开始时间">
            <a-input v-model:value="form.startTime" placeholder="2026-10-01 08:00:00" />
          </a-form-item>
          <a-form-item label="截止时间">
            <a-input v-model:value="form.deadline" placeholder="2026-10-15 23:59:59" />
          </a-form-item>
        </div>
      </a-form>
    </a-modal>

    <!-- 作业用例 -->
    <a-modal
      v-model:open="caseOpen"
      :title="`测试用例 - ${caseHomework?.title}`"
      width="860px"
      :footer="null"
    >
      <div class="mb-3 flex justify-between">
        <span class="text-gray-500">
          学生提交{{ languageLabel(caseHomework?.language) }}代码后将按以下用例自动判分
        </span>
        <a-button type="primary" size="small" @click="handleCaseAdd">新增用例</a-button>
      </div>
      <a-table
        :data-source="cases"
        row-key="id"
        size="small"
        :pagination="false"
        :columns="[
          { title: '名称', dataIndex: 'name', width: 100 },
          { title: '输入', dataIndex: 'inputText', ellipsis: true },
          { title: '期望输出', dataIndex: 'expectedOutput', ellipsis: true },
          { title: '权重', dataIndex: 'scoreWeight', width: 70 },
          { title: '操作', width: 120, key: 'action' },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-space>
              <a @click="handleCaseEdit(record)">编辑</a>
              <a-popconfirm title="删除用例？" @confirm="handleCaseDelete(record)">
                <a class="text-red-500">删除</a>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>

      <div v-if="caseFormVisible" class="mt-4 rounded border p-3">
        <div class="mb-2 font-medium">{{ caseForm.id ? '编辑用例' : '新增用例' }}</div>
        <div class="grid grid-cols-2 gap-3">
          <a-form-item label="用例名">
            <a-input v-model:value="caseForm.name" />
          </a-form-item>
          <a-form-item label="权重">
            <a-input-number v-model:value="caseForm.scoreWeight" :min="0.1" />
          </a-form-item>
          <a-form-item label="标准输入(stdin)">
            <a-textarea v-model:value="caseForm.inputText" :rows="3" class="font-mono" />
          </a-form-item>
          <a-form-item label="期望输出">
            <a-textarea v-model:value="caseForm.expectedOutput" :rows="3" class="font-mono" />
          </a-form-item>
        </div>
        <a-space>
          <a-button type="primary" size="small" @click="handleCaseSave">保存</a-button>
          <a-button size="small" @click="caseFormVisible = false">取消</a-button>
        </a-space>
      </div>
    </a-modal>
  </Page>
</template>
