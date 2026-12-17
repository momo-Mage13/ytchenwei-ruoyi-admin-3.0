import type { VbenFormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { formatDateTime } from '../../edu/components/format';

/**
 * 搜索表单配置
 */
export function querySchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '学生姓名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入学生姓名',
        allowClear: true,
      },
    },
    {
      fieldName: 'studentNo',
      label: '学号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入学号',
        allowClear: true,
      },
    },
    {
      fieldName: 'gender',
      label: '性别',
      component: 'Select',
      componentProps: {
        placeholder: '请选择性别',
        allowClear: true,
        options: [
          { label: '男', value: '1' },
          { label: '女', value: '0' },
        ],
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
          { label: '在读', value: '1' },
          { label: '休学', value: '0' },
          { label: '毕业', value: '2' },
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
    title: '学号',
    field: 'studentNo',
    minWidth: 130,
  },
  {
    title: '学生姓名',
    field: 'name',
    minWidth: 120,
  },
  {
    title: '性别',
    field: 'gender',
    minWidth: 80,
    align: 'center',
    slots: { default: 'gender' },
  },
  {
    title: '年龄',
    field: 'age',
    minWidth: 80,
    align: 'center',
  },
  {
    title: '联系电话',
    field: 'phone',
    minWidth: 130,
  },
  {
    title: '邮箱',
    field: 'email',
    minWidth: 180,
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
