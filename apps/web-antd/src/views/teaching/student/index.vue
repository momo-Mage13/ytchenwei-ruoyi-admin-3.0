<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';
import type { StudentForm } from '#/api/teaching';

import { Page, useVbenModal } from '@vben/common-ui';
import { getVxePopupContainer } from '@vben/utils';

import { Modal, Popconfirm, Space } from 'ant-design-vue';

import { useVbenVxeGrid, vxeCheckboxChecked } from '#/adapter/vxe-table';
import { TeachingAPI } from '#/api/teaching';
import { commonDownloadExcel } from '#/utils/file/download';

import { columns, querySchema } from './data';
import studentModal from './student-modal.vue';
import StudentDetailDrawer from './detail-drawer.vue';
import StudentCoursesDrawer from './courses-drawer.vue';
import StudentImportModal from './import-modal.vue';

const formOptions: VbenFormProps = {
  commonConfig: {
    labelWidth: 80,
    componentProps: {
      allowClear: true,
    },
  },
  schema: querySchema(),
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    reserve: true,
  },
  columns,
  height: 'auto',
  keepSource: true,
  pagerConfig: {},
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues = {}) => {
        return await TeachingAPI.getStudentList({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          ...formValues,
        });
      },
    },
  },
  rowConfig: {
    keyField: 'id',
  },
  id: 'teaching-student-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
});

const [StudentModal, modalApi] = useVbenModal({
  connectedComponent: studentModal,
});

const [StudentDetailModal, detailDrawerApi] = useVbenModal({
  connectedComponent: StudentDetailDrawer,
});

const [StudentCoursesModal, coursesDrawerApi] = useVbenModal({
  connectedComponent: StudentCoursesDrawer,
});

const [StudentImportModal, importModalApi] = useVbenModal({
  connectedComponent: StudentImportModal,
});

function handleAdd() {
  modalApi.setData({});
  modalApi.open();
}

async function handleEdit(row: Required<StudentForm>) {
  modalApi.setData({ id: row.id });
  modalApi.open();
}

async function handleDelete(row: Required<StudentForm>) {
  await TeachingAPI.deleteStudent([row.id]);
  await tableApi.query();
}

function handleMultiDelete() {
  const rows = tableApi.grid.getCheckboxRecords();
  const ids = rows.map((row: Required<StudentForm>) => row.id);
  Modal.confirm({
    title: '提示',
    okType: 'danger',
    content: `确认删除选中的${ids.length}条记录吗？`,
    onOk: async () => {
      await TeachingAPI.deleteStudent(ids);
      await tableApi.query();
    },
  });
}

// 批量导入
function handleBatchImport() {
  importModalApi.open();
}

// 查看详情
function handleViewDetail(row: Required<StudentForm>) {
  detailDrawerApi.setData({ id: row.id });
  detailDrawerApi.open();
}

// 查看选课
function handleViewCourses(row: Required<StudentForm>) {
  coursesDrawerApi.setData({ id: row.id, name: row.name });
  coursesDrawerApi.open();
}

function handleExport() {
  commonDownloadExcel(
    TeachingAPI.studentExport,
    '学生数据',
    tableApi.formApi.form.values,
    {
      fieldMappingTime: formOptions.fieldMappingTime,
    },
  );
}

function getGenderText(gender: string) {
  return gender === '1' ? '男' : '女';
}

function getGenderColor(gender: string) {
  return gender === '1' ? 'blue' : 'pink';
}

function getStatusText(status: string) {
  const statusMap: Record<string, string> = {
    '1': '在读',
    '0': '休学',
    '2': '毕业',
  };
  return statusMap[status] || status;
}

function getStatusColor(status: string) {
  const colorMap: Record<string, string> = {
    '1': 'success',
    '0': 'warning',
    '2': 'default',
  };
  return colorMap[status] || 'default';
}
</script>

<template>
  <Page :auto-content-height="true">
    <BasicTable table-title="学生列表">
      <template #toolbar-tools>
        <Space>
          <a-button
            v-access:code="['teaching:student:import']"
            @click="handleBatchImport"
          >
            📥 批量导入
          </a-button>
          <a-button
            v-access:code="['teaching:student:export']"
            @click="handleExport"
          >
            {{ $t('pages.common.export') }}
          </a-button>
          <a-button
            :disabled="!vxeCheckboxChecked(tableApi)"
            danger
            type="primary"
            v-access:code="['teaching:student:remove']"
            @click="handleMultiDelete"
          >
            {{ $t('pages.common.delete') }}
          </a-button>
          <a-button
            type="primary"
            v-access:code="['teaching:student:add']"
            @click="handleAdd"
          >
            {{ $t('pages.common.add') }}
          </a-button>
        </Space>
      </template>
      <template #gender="{ row }">
        <a-tag :color="getGenderColor(row.gender)">
          {{ getGenderText(row.gender) }}
        </a-tag>
      </template>
      <template #status="{ row }">
        <a-tag :color="getStatusColor(row.status)">
          {{ getStatusText(row.status) }}
        </a-tag>
      </template>
      <template #action="{ row }">
        <Space>
          <ghost-button @click.stop="handleViewDetail(row)">
            详情
          </ghost-button>
          <ghost-button @click.stop="handleViewCourses(row)">
            选课
          </ghost-button>
          <ghost-button @click.stop="handleEdit(row)">
            {{ $t('pages.common.edit') }}
          </ghost-button>
          <Popconfirm
            :get-popup-container="getVxePopupContainer"
            placement="left"
            title="确认删除？"
            @confirm="handleDelete(row)"
          >
            <ghost-button
              danger
              @click.stop=""
              v-access:code="['teaching:student:remove']"
            >
              {{ $t('pages.common.delete') }}
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>
    <StudentModal @reload="tableApi.query()" />
    <StudentDetailModal />
    <StudentCoursesModal />
    <StudentImportModal @reload="tableApi.query()" />
  </Page>
</template>
