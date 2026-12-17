<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { message, Popconfirm, Select, Space } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { JudgeCaseAPI } from '#/api/edu/judgeCase';
import { KnowledgePointAPI } from '#/api/edu/knowledgePoint';
import { TeachingAPI } from '#/api/teaching';
import { TrainingAPI } from '#/api/edu/training';

import TrainingEditModal from '../components/TrainingEditModal.vue';
import { LANGUAGE_COLOR, LANGUAGE_OPTIONS, languageLabel } from '../components/languages';

const STARTER_CODE: Record<string, string> = {
  c: '#include <stdio.h>\n\nint main()\n{\n    return 0;\n}',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main()\n{\n    return 0;\n}',
  java: 'public class Main {\n    public static void main(String[] args) {\n\n    }\n}',
  python: '# Python 代码\n',
};

function onStageLanguageChange(v: string) {
  if (
    !stageForm.starterCode?.trim() ||
    Object.values(STARTER_CODE).includes(stageForm.starterCode)
  ) {
    stageForm.starterCode = STARTER_CODE[v] ?? STARTER_CODE.c;
  }
}

const courses = ref<any[]>([]);
const kps = ref<any[]>([]);
const courseId = ref<string | undefined>();
const route = useRoute();

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  const fromQuery = route.query.courseId ? String(route.query.courseId) : undefined;
  if (courses.value.length > 0) {
    const matched =
      fromQuery && courses.value.some((c) => String(c.id) === fromQuery)
        ? fromQuery
        : String(courses.value[0]!.id);
    courseId.value = matched;
    kps.value = await KnowledgePointAPI.getAll(matched);
    await tableApi.query();
  }
});

async function onCourseChange() {
  if (courseId.value) {
    kps.value = await KnowledgePointAPI.getAll(courseId.value);
  }
  await tableApi.query();
}

const gridOptions: VxeGridProps = {
  columns: [
    { title: '实训名称', field: 'name', minWidth: 200 },
    {
      title: '解锁模式',
      field: 'gateMode',
      width: 100,
      align: 'center',
      formatter: ({ cellValue }) => (cellValue === 1 ? '闯关制' : '自由'),
    },
    { title: '课时', field: 'hours', width: 70, align: 'center' },
    {
      title: '状态',
      field: 'status',
      width: 90,
      align: 'center',
      slots: { default: 'status' },
    },
    { title: '操作', field: 'action', fixed: 'right', width: 260, slots: { default: 'action' } },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: {},
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        return await TrainingAPI.getList({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          courseId: courseId.value,
        });
      },
    },
  },
  rowConfig: { keyField: 'id' },
  id: 'edu-training-admin-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({ gridOptions });

// ===== 实训编辑（含任务书/指导书，共享组件） =====
const editModalRef = ref<InstanceType<typeof TrainingEditModal>>();
const courseOptions = computed(() =>
  courses.value.map((c) => ({ label: c.title, value: String(c.id) })),
);

function handleAdd() {
  if (!courseId.value) {
    message.warning('请先选择课程');
    return;
  }
  editModalRef.value?.open({ courseId: courseId.value });
}

function handleEdit(row: any) {
  editModalRef.value?.open(row);
}

async function onTrainingSaved() {
  await tableApi.query();
}

async function handleDelete(row: any) {
  await TrainingAPI.remove([row.id]);
  await tableApi.query();
}

async function handlePublish(row: any) {
  await TrainingAPI.publish(row.id);
  message.success('已发布');
  await tableApi.query();
}

// ===== 关卡管理 =====
const stageOpen = ref(false);
const stageTraining = ref<any>(null);
const stages = ref<any[]>([]);
const stageForm = reactive<any>({});
const stageFormVisible = ref(false);

async function handleStages(row: any) {
  stageTraining.value = row;
  stageOpen.value = true;
  stages.value = await TrainingAPI.stages(row.id);
}

async function loadStages() {
  stages.value = await TrainingAPI.stages(stageTraining.value.id);
}

function handleStageAdd() {
  stageFormVisible.value = true;
  Object.assign(stageForm, {
    id: undefined,
    trainingId: stageTraining.value.id,
    name: '',
    description: '',
    guidance: '',
    language: 'c',
    starterCode: STARTER_CODE.c,
    knowledgePoints: [],
    passScore: 60,
    sortOrder: stages.value.length + 1,
  });
}

async function handleStageEdit(row: any) {
  Object.assign(stageForm, {
    ...row,
    language: row.language || 'c',
    knowledgePoints: row.knowledgePoints ? String(row.knowledgePoints).split(',') : [],
  });
  stageFormVisible.value = true;
}

async function handleStageSave() {
  if (!stageForm.name) {
    message.warning('请填写关卡名称');
    return;
  }
  await TrainingAPI.stageSave({
    ...stageForm,
    knowledgePoints: (stageForm.knowledgePoints || []).join(','),
  });
  message.success('已保存');
  stageFormVisible.value = false;
  await loadStages();
}

async function handleStageDelete(row: any) {
  await TrainingAPI.stageRemove([row.id]);
  await loadStages();
}

// ===== 关卡用例 =====
const caseStage = ref<any>(null);
const caseOpen = ref(false);
const stageCases = ref<any[]>([]);
const caseForm = reactive<any>({});
const caseFormVisible = ref(false);

async function handleStageCases(stage: any) {
  caseStage.value = stage;
  stageCases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_TRAINING, stage.id);
}

function handleCaseAdd() {
  caseFormVisible.value = true;
  Object.assign(caseForm, {
    id: undefined,
    bizType: JudgeCaseAPI.BIZ_TRAINING,
    bizId: caseStage.value.id,
    name: `用例${stageCases.value.length + 1}`,
    inputText: '',
    expectedOutput: '',
    scoreWeight: 1,
    sortOrder: stageCases.value.length + 1,
  });
}

async function handleCaseSave() {
  await JudgeCaseAPI.save({ ...caseForm });
  message.success('已保存');
  caseFormVisible.value = false;
  stageCases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_TRAINING, caseStage.value.id);
}

async function handleCaseEdit(row: any) {
  caseFormVisible.value = true;
  Object.assign(caseForm, row);
}

async function handleCaseDelete(row: any) {
  await JudgeCaseAPI.remove([row.id]);
  stageCases.value = await JudgeCaseAPI.getList(JudgeCaseAPI.BIZ_TRAINING, caseStage.value.id);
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
    <BasicTable table-title="实训项目管理">
      <template #toolbar-tools>
        <Space>
          <a-button
            type="primary"
            v-access:code="['education:training:add']"
            @click="handleAdd"
          >
            新增实训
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
            v-access:code="['education:training:edit']"
            @click.stop="handleStages(row)"
          >
            关卡
          </ghost-button>
          <ghost-button
            v-if="row.status !== 1"
            v-access:code="['education:training:edit']"
            @click.stop="handlePublish(row)"
          >
            发布
          </ghost-button>
          <ghost-button
            v-access:code="['education:training:edit']"
            @click.stop="handleEdit(row)"
          >
            编辑
          </ghost-button>
          <Popconfirm title="确认删除？" @confirm="handleDelete(row)">
            <ghost-button
              danger
              v-access:code="['education:training:remove']"
              @click.stop=""
            >
              删除
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>

    <!-- 实训编辑（共享组件） -->
    <TrainingEditModal
      ref="editModalRef"
      :courses="courseOptions"
      :default-course-id="courseId"
      @saved="onTrainingSaved"
    />

    <!-- 关卡管理 -->
    <a-modal
      v-model:open="stageOpen"
      :title="`关卡管理 - ${stageTraining?.name}`"
      width="980px"
      :footer="null"
    >
      <div class="mb-3 flex justify-between">
        <span class="text-gray-500">闯关模式下学生须达到过关分才能解锁下一关</span>
        <a-button type="primary" size="small" @click="handleStageAdd">新增关卡</a-button>
      </div>
      <a-table
        :data-source="stages"
        row-key="id"
        size="small"
        :pagination="false"
        :columns="[
          { title: '#', dataIndex: 'sortOrder', width: 50 },
          { title: '关卡名称', dataIndex: 'name', width: 160 },
          { title: '任务描述', dataIndex: 'description', ellipsis: true },
          { title: '语言', dataIndex: 'language', width: 70, align: 'center' },
          { title: '过关分', dataIndex: 'passScore', width: 80 },
          { title: '操作', width: 180, key: 'action' },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'language'">
            <a-tag :color="LANGUAGE_COLOR[record.language || 'c'] || 'blue'" class="text-xs">
              {{ languageLabel(record.language) }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a @click="handleStageCases(record); stageOpen = false; caseOpen = true">用例</a>
              <a @click="handleStageEdit(record)">编辑</a>
              <a-popconfirm title="删除关卡？" @confirm="handleStageDelete(record)">
                <a class="text-red-500">删除</a>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>

      <div v-if="stageFormVisible" class="mt-4 rounded border p-3">
        <div class="mb-2 font-medium">{{ stageForm.id ? '编辑关卡' : '新增关卡' }}</div>
        <div class="grid grid-cols-4 gap-3">
          <a-form-item label="关卡名称">
            <a-input v-model:value="stageForm.name" />
          </a-form-item>
          <a-form-item label="编程语言">
            <a-select
              v-model:value="stageForm.language"
              :options="[...LANGUAGE_OPTIONS]"
              @change="onStageLanguageChange"
            />
          </a-form-item>
          <a-form-item label="过关分(0-100)">
            <a-input-number v-model:value="stageForm.passScore" :min="0" :max="100" />
          </a-form-item>
          <a-form-item label="排序">
            <a-input-number v-model:value="stageForm.sortOrder" :min="1" />
          </a-form-item>
        </div>
        <a-form-item label="任务描述">
          <a-textarea v-model:value="stageForm.description" :rows="3" />
        </a-form-item>
        <a-form-item label="分步引导（学生编码时可查看）">
          <a-textarea v-model:value="stageForm.guidance" :rows="3" />
        </a-form-item>
        <a-form-item label="关联知识点">
          <a-select
            v-model:value="stageForm.knowledgePoints"
            mode="multiple"
            :options="kps.map((k) => ({ label: k.name, value: String(k.id) }))"
            placeholder="选择知识点"
          />
        </a-form-item>
        <a-form-item label="起始代码">
          <a-textarea v-model:value="stageForm.starterCode" :rows="6" class="font-mono" />
        </a-form-item>
        <a-space>
          <a-button type="primary" size="small" @click="handleStageSave">保存</a-button>
          <a-button size="small" @click="stageFormVisible = false">取消</a-button>
        </a-space>
      </div>
    </a-modal>

    <!-- 关卡用例 -->
    <a-modal
      v-model:open="caseOpen"
      :title="`关卡用例 - ${caseStage?.name}`"
      width="860px"
      :footer="null"
      @cancel="stageOpen = true"
    >
      <div class="mb-3 flex justify-between">
        <span class="text-gray-500">学生提交关卡代码后按以下用例自动判分</span>
        <a-button type="primary" size="small" @click="handleCaseAdd">新增用例</a-button>
      </div>
      <a-table
        :data-source="stageCases"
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
