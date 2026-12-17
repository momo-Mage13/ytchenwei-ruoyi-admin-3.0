<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';
import type { CourseForm } from '#/api/teaching';

import { Page, useVbenModal } from '@vben/common-ui';
import { getVxePopupContainer } from '@vben/utils';

import { message, Modal, Popconfirm, Space } from 'ant-design-vue';

import { useVbenVxeGrid, vxeCheckboxChecked } from '#/adapter/vxe-table';
import { TeachingAPI } from '#/api/teaching';
import { commonDownloadExcel } from '#/utils/file/download';

import { columns, querySchema } from './data';
import ContentDrawer from './content-drawer.vue';
import courseModal from './course-modal.vue';
import CourseDetailDrawer from './detail-drawer.vue';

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
        return await TeachingAPI.getCourseList({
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
  id: 'teaching-course-index',
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
});

const [CourseModal, modalApi] = useVbenModal({
  connectedComponent: courseModal,
});

const [CourseDetailModal, detailDrawerApi] = useVbenModal({
  connectedComponent: CourseDetailDrawer,
});

const [CourseContentModal, contentDrawerApi] = useVbenModal({
  connectedComponent: ContentDrawer,
});

function handleAdd() {
  modalApi.setData({});
  modalApi.open();
}

async function handleEdit(row: Required<CourseForm>) {
  modalApi.setData({ id: row.id });
  modalApi.open();
}

async function handleDelete(row: Required<CourseForm>) {
  await TeachingAPI.deleteCourse([row.id]);
  await tableApi.query();
}

function handleMultiDelete() {
  const rows = tableApi.grid.getCheckboxRecords();
  const ids = rows.map((row: Required<CourseForm>) => row.id);
  Modal.confirm({
    title: '提示',
    okType: 'danger',
    content: `确认删除选中的${ids.length}条记录吗？`,
    onOk: async () => {
      await TeachingAPI.deleteCourse(ids);
      await tableApi.query();
    },
  });
}

// 批量发布
async function handleBatchPublish() {
  const rows = tableApi.grid.getCheckboxRecords();
  if (rows.length === 0) {
    message.warning('请先选择要发布的课程');
    return;
  }
  
  Modal.confirm({
    title: '确认发布',
    content: `确认发布选中的${rows.length}门课程吗？`,
    onOk: async () => {
      try {
        const promises = rows.map((row: Required<CourseForm>) =>
          TeachingAPI.saveCourse({ ...row, status: '1' })
        );
        await Promise.all(promises);
        message.success('发布成功');
        await tableApi.query();
      } catch {
        message.error('发布失败');
      }
    },
  });
}

// 批量下架
async function handleBatchUnpublish() {
  const rows = tableApi.grid.getCheckboxRecords();
  if (rows.length === 0) {
    message.warning('请先选择要下架的课程');
    return;
  }
  
  Modal.confirm({
    title: '确认下架',
    content: `确认下架选中的${rows.length}门课程吗？`,
    onOk: async () => {
      try {
        const promises = rows.map((row: Required<CourseForm>) =>
          TeachingAPI.saveCourse({ ...row, status: '0' })
        );
        await Promise.all(promises);
        message.success('下架成功');
        await tableApi.query();
      } catch {
        message.error('下架失败');
      }
    },
  });
}

// 查看详情
function handleViewDetail(row: Required<CourseForm>) {
  detailDrawerApi.setData({ id: row.id });
  detailDrawerApi.open();
}

// 课程内容管理（资料/知识库/图谱/学生名单）
function handleContent(row: Required<CourseForm>) {
  contentDrawerApi.setData({ id: row.id, courseName: row.title });
  contentDrawerApi.open();
}

function handleExport() {
  commonDownloadExcel(
    TeachingAPI.courseExport,
    '课程数据',
    tableApi.formApi.form.values,
    {
      fieldMappingTime: formOptions.fieldMappingTime,
    },
  );
}

function getStatusText(status: string) {
  return status === '1' ? '已发布' : '未发布';
}

function getStatusColor(status: string) {
  return status === '1' ? 'success' : 'default';
}
</script>

<template>
  <Page :auto-content-height="true">
    <BasicTable table-title="课程列表">
      <template #toolbar-tools>
        <Space>
          <a-button
            :disabled="!vxeCheckboxChecked(tableApi)"
            type="primary"
            v-access:code="['edu:course:edit']"
            @click="handleBatchPublish"
          >
            批量发布
          </a-button>
          <a-button
            :disabled="!vxeCheckboxChecked(tableApi)"
            type="default"
            v-access:code="['edu:course:edit']"
            @click="handleBatchUnpublish"
          >
            批量下架
          </a-button>
          <a-button
            v-access:code="['edu:course:export']"
            @click="handleExport"
          >
            {{ $t('pages.common.export') }}
          </a-button>
          <a-button
            :disabled="!vxeCheckboxChecked(tableApi)"
            danger
            type="primary"
            v-access:code="['edu:course:remove']"
            @click="handleMultiDelete"
          >
            {{ $t('pages.common.delete') }}
          </a-button>
          <a-button
            type="primary"
            v-access:code="['edu:course:add']"
            @click="handleAdd"
          >
            {{ $t('pages.common.add') }}
          </a-button>
        </Space>
      </template>
      <template #status="{ row }">
        <a-tag :color="getStatusColor(row.status)">
          {{ getStatusText(row.status) }}
        </a-tag>
      </template>
      <template #action="{ row }">
        <Space>
          <ghost-button
            v-access:code="['education:courseMaterial:list']"
            @click.stop="handleContent(row)"
          >
            课程内容
          </ghost-button>
          <ghost-button @click.stop="handleViewDetail(row)">
            详情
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
              v-access:code="['edu:course:remove']"
            >
              {{ $t('pages.common.delete') }}
            </ghost-button>
          </Popconfirm>
        </Space>
      </template>
    </BasicTable>
    <CourseModal @reload="tableApi.query()" />
    <CourseDetailModal />
    <CourseContentModal @reload="tableApi.query()" />
  </Page>
</template>
