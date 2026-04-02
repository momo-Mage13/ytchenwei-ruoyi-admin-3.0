<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';
import type { Homework } from '#/api/education/homework/model';

import { ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page, useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { preferences } from '@vben/preferences';
import { getVxePopupContainer } from '@vben/utils';

import {
  Avatar,
  Dropdown,
  Menu,
  MenuItem,
  Modal,
  Popconfirm,
  message,
  Space,
} from 'ant-design-vue';

import { useVbenVxeGrid, vxeCheckboxChecked } from '#/adapter/vxe-table';
import { TableSwitch } from '#/components/table';
import { commonDownloadExcel } from '#/utils/file/download';

import { columns, querySchema } from './data';
import HomeworkDrawerComponent from './homework-drawer.vue';
import HomeworkImportModalComponent from './homework-import-modal.vue';
import HomeworkInfoModalComponent from './homework-info-modal.vue';
import HomeworkResetPwdModalComponent from './homework-reset-pwd-modal.vue';

/**
 * 导入
 */
const [HomeworkImportModal, homeworkImportModalApi] = useVbenModal({
  connectedComponent: HomeworkImportModalComponent,
});

function handleImport() {
  homeworkImportModalApi.open();
}

// 左边部门用
const selectDeptId = ref<string[]>([]);

const formOptions: VbenFormProps = {
  schema: querySchema(),
  commonConfig: {
    labelWidth: 80,
    componentProps: {
      allowClear: true,
    },
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  handleReset: async () => {
    selectDeptId.value = [];

    const { formApi, reload } = tableApi;
    await formApi.resetForm();
    const formValues = formApi.form.values;
    formApi.setLatestSubmissionValues(formValues);
    await reload(formValues);
  },
  // 日期选择格式化
  fieldMappingTime: [
    [
      'createTime',
      ['params[beginTime]', 'params[endTime]'],
      ['YYYY-MM-DD 00:00:00', 'YYYY-MM-DD 23:59:59'],
    ],
  ],
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    // 高亮
    highlight: true,
    // 翻页时保留选中状态
    reserve: true,
    // 点击行选中
    trigger: 'default',
    checkMethod: ({ row }) => row?.homeworkId !== 1,
  },
  columns,
  height: 'auto',
  keepSource: true,
  pagerConfig: {},
  proxyConfig: {
    ajax: {
      query: async ({ page: _page }, formValues = {}) => {
        // 部门树选择处理
        if (selectDeptId.value.length === 1) {
          formValues.deptId = selectDeptId.value[0];
        } else {
          Reflect.deleteProperty(formValues, 'deptId');
        }

        // ✅ 纯前端模拟空数据，不调用后端接口
        return {
          rows: [],
          total: 0,
        };
      },
    },
  },
  rowConfig: {
    keyField: 'homeworkId',
    height: 48,
  },
  id: 'education-homework-index',
};
const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
});

const [HomeworkDrawer, homeworkDrawerApi] = useVbenDrawer({
  connectedComponent: HomeworkDrawerComponent,
});

function handleAdd() {
  homeworkDrawerApi.setData({});
  homeworkDrawerApi.open();
}

function handleEdit(row: Homework) {
  homeworkDrawerApi.setData({ id: row.homeworkId });
  homeworkDrawerApi.open();
}

async function handleDelete(_row: Homework) {
  // ✅ 纯前端模拟删除，不调用后端接口
  message.success('删除成功（模拟）');
  await tableApi.query();
}

function handleMultiDelete() {
  const rows = tableApi.grid.getCheckboxRecords();
  const ids = rows.map((row: Homework) => row.homeworkId);
  Modal.confirm({
    title: '提示',
    okType: 'danger',
    content: `确认删除选中的${ids.length}条记录吗？`,
    onOk: async () => {
      // ✅ 纯前端模拟批量删除，不调用后端接口
      message.success('批量删除成功（模拟）');
      await tableApi.query();
    },
  });
}

function handleDownloadExcel() {
  // ✅ 纯前端模拟导出，不调用后端接口
  commonDownloadExcel(
    () => Promise.resolve(),
    '作业管理',
    tableApi.formApi.form.values,
    {
      fieldMappingTime: formOptions.fieldMappingTime,
    },
  );
  message.success('导出成功（模拟）');
}

const [HomeworkInfoModal, homeworkInfoModalApi] = useVbenModal({
  connectedComponent: HomeworkInfoModalComponent,
});
function handleHomeworkInfo(row: Homework) {
  homeworkInfoModalApi.setData({ homeworkId: row.homeworkId });
  homeworkInfoModalApi.open();
}

const [HomeworkResetPwdModal, homeworkResetPwdModalApi] = useVbenModal({
  connectedComponent: HomeworkResetPwdModalComponent,
});

function handleResetPwd(record: Homework) {
  homeworkResetPwdModalApi.setData({ record });
  homeworkResetPwdModalApi.open();
}

const { hasAccessByCodes } = useAccess();
</script>

<template>
  <Page :auto-content-height="true">
    <div class="flex h-full gap-[8px]">
      <BasicTable class="flex-1 overflow-hidden" table-title="作业列表">
        <template #toolbar-tools>
          <Space>
            <a-button
              v-access:code="['system:homework:export']"
              @click="handleDownloadExcel"
            >
              {{ $t('pages.common.export') }}
            </a-button>
            <a-button
              v-access:code="['system:homework:import']"
              @click="handleImport"
            >
              {{ $t('pages.common.import') }}
            </a-button>
            <a-button
              :disabled="!vxeCheckboxChecked(tableApi)"
              danger
              type="primary"
              v-access:code="['system:homework:remove']"
              @click="handleMultiDelete"
            >
              {{ $t('pages.common.delete') }}
            </a-button>
            <a-button
              type="primary"
              v-access:code="['system:homework:add']"
              @click="handleAdd"
            >
              {{ $t('pages.common.add') }}
            </a-button>
          </Space>
        </template>
        <template #avatar="{ row }">
          <!-- 可能要判断空字符串情况 所以没有使用?? -->
          <Avatar :src="row.avatar || preferences.app.defaultAvatar" />
        </template>
        <template #status="{ row }">
          <TableSwitch
            v-model="row.status"
            :api="
              async () => {
                message.info('状态切换（模拟）');
                return true;
              }
            "
            :disabled="
              row.homeworkId === 1 ||
              !hasAccessByCodes(['system:homework:edit'])
            "
            :reload="() => tableApi.query()"
          />
        </template>
        <template #action="{ row }">
          <template v-if="row.homeworkId !== 1">
            <Space>
              <GhostButton
                v-access:code="['system:homework:edit']"
                @click.stop="handleEdit(row)"
              >
                {{ $t('pages.common.edit') }}
              </GhostButton>
              <Popconfirm
                :get-popup-container="getVxePopupContainer"
                placement="left"
                title="确认删除？"
                @confirm="handleDelete(row)"
              >
                <GhostButton danger v-access:code="['system:homework:remove']">
                  {{ $t('pages.common.delete') }}
                </GhostButton>
              </Popconfirm>
            </Space>
            <Dropdown
              :get-popup-container="getVxePopupContainer"
              placement="bottomRight"
            >
              <template #overlay>
                <Menu>
                  <MenuItem key="1" @click="handleHomeworkInfo(row)">
                    作业信息
                  </MenuItem>
                  <span v-access:code="['system:homework:resetPwd']">
                    <MenuItem key="2" @click="handleResetPwd(row)">
                      重置密码
                    </MenuItem>
                  </span>
                </Menu>
              </template>
              <a-button size="small" type="link">
                {{ $t('pages.common.more') }}
              </a-button>
            </Dropdown>
          </template>
        </template>
      </BasicTable>
    </div>
    <HomeworkImportModal @reload="tableApi.query()" />
    <HomeworkDrawer @reload="tableApi.query()" />
    <HomeworkInfoModal />
    <HomeworkResetPwdModal />
  </Page>
</template>
