<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';

import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Popconfirm, Select, Space } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { JudgeCaseAPI } from '#/api/edu/judgeCase';
import { KnowledgePointAPI } from '#/api/edu/knowledgePoint';
import { QuestionAPI } from '#/api/edu/question';
import { TeachingAPI } from '#/api/teaching';

import { LANGUAGE_OPTIONS, languageLabel } from '../components/languages';

const STARTER_CODE: Record<string, string> = {
  c: '#include <stdio.h>\n\nint main()\n{\n    return 0;\n}',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main()\n{\n    return 0;\n}',
  java: 'public class Main {\n    public static void main(String[] args) {\n\n    }\n}',
  python: '# Python 代码\n',
};

function onQuestionLanguageChange(v: string) {
  if (!form.starterCode?.trim() || Object.values(STARTER_CODE).includes(form.starterCode)) {
    form.starterCode = STARTER_CODE[v] ?? STARTER_CODE.c;
  }
}

const courses = ref<any[]>([]);
const kps = ref<any[]>([]);
const courseId = ref<string | undefined>();

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await onCourseChange();
  }
});

async function onCourseChange() {
  if (!courseId.value) return;
  kps.value = await KnowledgePointAPI.getAll(courseId.value);
  await tableApi.query();
}

const gridOptions: VxeGridProps = {
  columns: [
    {
      title: '类型',
      field: 'type',
      width: 90,
      align: 'center',
      formatter: ({ cellValue }) => (cellValue === 1 ? '单选题' : '编程题'),
    },
    { title: '题干', field: 'title', minWidth: 260, showOverflow: true },
    {
      title: '语言',
      field: 'language',
      width: 70,
      align: 'center',
      formatter: ({ cellValue, row }) => (row.type === 2 ? languageLabel(cellValue) : '-'),
    },
    {
      title: '知识点',
      field: 'knowledgePoints',
      minWidth: 140,
      formatter: ({ cellValue }) => kpNames(cellValue),
    },
    {
      title: '难度',
      field: 'difficulty',
      width: 80,
      align: 'center',
    },
    {
      title: '状态',
      field: 'status',
      width: 90,
      align: 'center',
      formatter: ({ cellValue }) => (cellValue === 1 ? '启用' : '停用'),
    },
    { title: '操作', field: 'action', fixed: 'right', width: 200, slots: { default: 'action' } },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: {},
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        return await QuestionAPI.getList({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          courseId: courseId.value,
        });
      },
    },
  },
  rowConfig: { keyField: 'id' },
  id: 'edu-question-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({ gridOptions });

function kpNames(csv: string) {
  if (!csv) return '-';
  const ids = String(csv).split(',');
  return ids
    .map((id) => kps.value.find((k) => String(k.id) === id.trim())?.name || id.trim())
    .join('、');
}

// ===== 题目编辑 =====
const editOpen = ref(false);
const saving = ref(false);
const form = reactive<any>({
  type: 1,
  options: [{ label: 'A', text: '' }, { label: 'B', text: '' }, { label: 'C', text: '' }, { label: 'D', text: '' }],
});

function handleAdd() {
  if (!courseId.value) {
    message.warning('请先选择课程');
    return;
  }
  Object.assign(form, {
    id: undefined,
    courseId: courseId.value,
    type: 1,
    title: '',
    options: [
      { label: 'A', text: '' },
      { label: 'B', text: '' },
      { label: 'C', text: '' },
      { label: 'D', text: '' },
    ],
    answer: 'A',
    analysis: '',
    starterCode: '',
    language: 'c',
    knowledgePoints: [],
    difficulty: 2,
    status: 1,
  });
  editOpen.value = true;
}

async function handleEdit(row: any) {
  const detail = await QuestionAPI.getDetail(row.id);
  let options = [
    { label: 'A', text: '' },
    { label: 'B', text: '' },
    { label: 'C', text: '' },
    { label: 'D', text: '' },
  ];
  try {
    const parsed = detail.optionsJson ? JSON.parse(detail.optionsJson) : [];
    if (Array.isArray(parsed) && parsed.length > 0) {
      options = parsed;
    }
  } catch {
    /* 忽略非法JSON */
  }
  Object.assign(form, {
    ...detail,
    options,
    language: detail.language || 'c',
    knowledgePoints: detail.knowledgePoints ? String(detail.knowledgePoints).split(',') : [],
  });
  editOpen.value = true;
}

async function handleSave() {
  if (!form.title) {
    message.warning('请填写题干');
    return;
  }
  saving.value = true;
  try {
    const data: any = {
      id: form.id,
      courseId: form.courseId || courseId.value,
      type: form.type,
      title: form.title,
      analysis: form.analysis,
      knowledgePoints: (form.knowledgePoints || []).join(','),
      difficulty: form.difficulty,
      status: form.status,
    };
    if (form.type === 1) {
      data.optionsJson = JSON.stringify(form.options.filter((o: any) => o.text));
      data.answer = form.answer;
    } else {
      data.starterCode = form.starterCode;
      data.language = form.language || 'c';
    }
    await QuestionAPI.save(data);
    message.success('保存成功');
    editOpen.value = false;
    await tableApi.query();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: any) {
  await QuestionAPI.remove([row.id]);
  await tableApi.query();
}

// ===== 编程题用例管理 =====
const caseOpen = ref(false);
const caseQuestion = ref<any>(null);
const cases = ref<any[]>([]);
const caseForm = reactive<any>({});
const caseFormVisible = ref(false);

async function handleCases(row: any) {
  caseQuestion.value = row;
  caseOpen.value = true;
  cases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_EXERCISE, row.id);
}

async function loadCases() {
  if (!caseQuestion.value) return;
  cases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_EXERCISE, caseQuestion.value.id);
}

function handleCaseAdd() {
  caseFormVisible.value = true;
  Object.assign(caseForm, {
    id: undefined,
    bizType: JudgeCaseAPI.BIZ_EXERCISE,
    bizId: caseQuestion.value.id,
    name: `用例${cases.value.length + 1}`,
    inputText: '',
    expectedOutput: '',
    scoreWeight: 1,
    sortOrder: cases.value.length + 1,
  });
}

async function handleCaseSave() {
  if (!caseForm.name || caseForm.expectedOutput === undefined) {
    message.warning('请填写用例名与期望输出');
    return;
  }
  await JudgeCaseAPI.save({ ...caseForm });
  message.success('已保存');
  caseFormVisible.value = false;
  await loadCases();
}

async function handleCaseEdit(row: any) {
  caseFormVisible.value = true;
  Object.assign(caseForm, row);
}

async function handleCaseDelete(row: any) {
  await JudgeCaseAPI.remove([row.id]);
  await loadCases();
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
        @change="onCourseChange()"
      />
    </div>
    <BasicTable table-title="题库列表">
      <template #toolbar-tools>
        <Space>
          <a-button
            type="primary"
            v-access:code="['education:question:add']"
            @click="handleAdd"
          >
            新增题目
          </a-button>
        </Space>
      </template>
      <template #action="{ row }">
        <Space>
          <ghost-button
            v-if="row.type === 2"
            v-access:code="['education:question:edit']"
            @click.stop="handleCases(row)"
          >
            用例
          </ghost-button>
          <ghost-button
            v-access:code="['education:question:edit']"
            @click.stop="handleEdit(row)"
          >
            编辑
          </ghost-button>
          <Popconfirm title="确认删除？" @confirm="handleDelete(row)">
            <ghost-button
              danger
              v-access:code="['education:question:remove']"
              @click.stop=""
            >
              删除
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>

    <!-- 题目编辑 -->
    <a-modal
      v-model:open="editOpen"
      :title="form.id ? '编辑题目' : '新增题目'"
      width="720px"
      :confirm-loading="saving"
      @ok="handleSave"
    >
      <a-form layout="vertical">
        <a-form-item label="题型">
          <a-radio-group v-model:value="form.type" :disabled="!!form.id">
            <a-radio :value="1">单选题</a-radio>
            <a-radio :value="2">编程题（自动判分）</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="题干" required>
          <a-textarea v-model:value="form.title" :rows="3" placeholder="请输入题干" />
        </a-form-item>
        <template v-if="form.type === 1">
          <a-form-item
            v-for="(opt, i) in form.options"
            :key="opt.label"
            :label="`选项 ${opt.label}`"
          >
            <div class="flex items-center gap-2">
              <a-radio-group v-model:value="form.answer">
                <a-radio :value="opt.label">正确</a-radio>
              </a-radio-group>
              <a-input v-model:value="form.options[i]!.text" :placeholder="`选项${opt.label}内容`" />
            </div>
          </a-form-item>
        </template>
        <template v-else>
          <a-form-item label="编程语言">
            <a-select
              v-model:value="form.language"
              :options="[...LANGUAGE_OPTIONS]"
              style="width: 200px"
              @change="onQuestionLanguageChange"
            />
          </a-form-item>
          <a-form-item label="代码模板（学生初始代码）">
            <a-textarea
              v-model:value="form.starterCode"
              :rows="6"
              class="font-mono"
              placeholder="#include <stdio.h>&#10;int main() {&#10;    return 0;&#10;}"
            />
          </a-form-item>
        </template>
        <a-form-item label="关联知识点（可多选）">
          <a-select
            v-model:value="form.knowledgePoints"
            mode="multiple"
            :options="kps.map((k) => ({ label: k.name, value: String(k.id) }))"
            placeholder="选择知识点"
          />
        </a-form-item>
        <a-form-item label="解析">
          <a-textarea v-model:value="form.analysis" :rows="2" />
        </a-form-item>
        <div class="flex gap-4">
          <a-form-item label="难度(1-5)">
            <a-input-number v-model:value="form.difficulty" :min="1" :max="5" />
          </a-form-item>
          <a-form-item label="状态">
            <a-radio-group v-model:value="form.status">
              <a-radio :value="1">启用</a-radio>
              <a-radio :value="0">停用</a-radio>
            </a-radio-group>
          </a-form-item>
        </div>
      </a-form>
    </a-modal>

    <!-- 编程题用例 -->
    <a-modal
      v-model:open="caseOpen"
      :title="`测试用例 - ${caseQuestion?.title?.slice(0, 20)}`"
      width="860px"
      :footer="null"
    >
      <div class="mb-3 flex justify-between">
        <span class="text-gray-500">
          判分规则：编译通过后逐用例运行比对输出，按权重加权得客观分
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
