<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Popconfirm, Select, Space } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { KnowledgePointAPI } from '#/api/edu/knowledgePoint';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await reload();
  }
});

const kps = ref<any[]>([]);

async function reload() {
  if (!courseId.value) return;
  const list = await KnowledgePointAPI.getAll(courseId.value);
  kps.value = list || [];
}

const gridOptions: VxeGridProps = {
  columns: [
    { title: '名称', field: 'name', minWidth: 180 },
    { title: '分类', field: 'category', minWidth: 120 },
    { title: '排序', field: 'sortOrder', width: 80, align: 'center' },
    { title: '操作', field: 'action', fixed: 'right', width: 150, slots: { default: 'action' } },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: { enabled: false },
  proxyConfig: {
    ajax: {
      query: async () => ({ rows: kps.value, total: kps.value.length }),
    },
  },
  rowConfig: { keyField: 'id' },
  id: 'edu-knowledge-point-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({ gridOptions });

const editing = ref<any>(null);
const modalOpen = ref(false);

function handleAdd() {
  if (!courseId.value) {
    message.warning('请先选择课程');
    return;
  }
  editing.value = { courseId: courseId.value, sortOrder: kps.value.length + 1 };
  modalOpen.value = true;
}

function handleEdit(row: any) {
  editing.value = { ...row };
  modalOpen.value = true;
}

async function handleDelete(row: any) {
  await KnowledgePointAPI.remove([row.id]);
  await reload();
  await tableApi.query();
}

async function handleSave(data: any) {
  await KnowledgePointAPI.save(data);
  message.success('保存成功');
  modalOpen.value = false;
  await reload();
  await tableApi.query();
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
        @change="reload()"
      />
      <span class="text-gray-400 text-sm">
        知识点字典贯穿练习题、实训关卡、诊断与学情分析
      </span>
    </div>
    <BasicTable table-title="知识点列表">
      <template #toolbar-tools>
        <Space>
          <a-button
            type="primary"
            v-access:code="['education:knowledgePoint:add']"
            @click="handleAdd"
          >
            新增知识点
          </a-button>
        </Space>
      </template>
      <template #action="{ row }">
        <Space>
          <ghost-button
            v-access:code="['education:knowledgePoint:edit']"
            @click.stop="handleEdit(row)"
          >
            编辑
          </ghost-button>
          <Popconfirm title="确认删除？" @confirm="handleDelete(row)">
            <ghost-button
              danger
              v-access:code="['education:knowledgePoint:remove']"
              @click.stop=""
            >
              删除
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>

    <a-modal
      v-model:open="modalOpen"
      :title="editing?.id ? '编辑知识点' : '新增知识点'"
      @ok="handleSave(editing)"
    >
      <a-form layout="vertical">
        <a-form-item label="名称" required>
          <a-input v-model:value="editing.name" placeholder="如：循环结构" />
        </a-form-item>
        <a-form-item label="分类">
          <a-input v-model:value="editing.category" placeholder="如：基础语法 / 进阶" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model:value="editing.sortOrder" :min="1" />
        </a-form-item>
      </a-form>
    </a-modal>
  </Page>
</template>
