import type { VbenFormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { formatDateTime } from '../../edu/components/format';

/**
 * 搜索表单配置
 */
export function querySchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'courseName',
      label: '课程名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入课程名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'teacher',
      label: '授课教师',
      component: 'Input',
      componentProps: {
        placeholder: '请输入教师姓名',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择状态',
        allowClear: true,
        options: [
          { label: '已发布', value: '1' },
          { label: '未发布', value: '0' },
        ],
      },
    },
  ];
}

/**
 * 表格列配置
 */
export const columns: VxeGridProps['columns'] = [
  { type: 'checkbox', width: 50 },
  {
    title: '课程名称',
    field: 'title',
    minWidth: 200,
  },
  {
    title: '授课教师',
    field: 'teacher',
    minWidth: 120,
  },
  {
    title: '课程类别',
    field: 'courseCategory',
    minWidth: 110,
    align: 'center',
  },
  {
    title: '状态',
    field: 'status',
    minWidth: 100,
    align: 'center',
    slots: { default: 'status' },
  },
  {
    title: '创建时间',
    field: 'createTime',
    minWidth: 180,
    formatter: ({ cellValue }) => formatDateTime(cellValue),
  },
  {
    title: '操作',
    field: 'action',
    fixed: 'right',
    width: 180,
    slots: { default: 'action' },
  },
];
