import type { VbenFormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { TeachingAPI } from '#/api/teaching';

/**
 * 搜索表单配置
 */
export async function querySchema(): Promise<VbenFormSchema[]> {
  // 获取分类列表
  let categoryOptions: any[] = [];
  try {
    const categories = await TeachingAPI.getCategoryTree();
    // 将树形结构转换为扁平化的选项列表
    const flattenCategories = (cats: any[], parentId?: number): any[] => {
      return cats.reduce((acc, cat) => {
        const prefix = parentId ? '└─ ' : '';
        acc.push({
          label: prefix + cat.name,
          value: cat.id,
        });
        if (cat.children && cat.children.length > 0) {
          acc.push(...flattenCategories(cat.children, cat.id));
        }
        return acc;
      }, []);
    };
    categoryOptions = flattenCategories(categories);
  } catch (error) {
    console.error('加载分类列表失败：', error);
  }

  return [
    {
      fieldName: 'title',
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
      fieldName: 'categoryId',
      label: '课程分类',
      component: 'Select',
      componentProps: {
        placeholder: '请选择分类',
        allowClear: true,
        options: categoryOptions,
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
    title: '选课人数',
    field: 'students',
    minWidth: 100,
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
  },
  {
    title: '操作',
    field: 'action',
    fixed: 'right',
    width: 180,
    slots: { default: 'action' },
  },
];
