import type { Component } from 'vue';

/**
 * 统计卡片属性
 */
export interface CountCardProps {
  /** 标题 */
  title: string;
  /** 数值 */
  value: number | string;
  /** 副标题 */
  subtitle?: string;
  /** 图标组件 */
  icon?: Component;
  /** 数值颜色 */
  valueColor?: string;
  /** 是否可悬停 */
  hoverable?: boolean;
  /** 前缀 */
  prefix?: string;
  /** 后缀 */
  suffix?: string;
}

/**
 * 详情项配置
 */
export interface DetailItem {
  /** 字段名 */
  field: string;
  /** 标签文本 */
  label: string;
  /** 占据列数 */
  span?: number;
  /** 字典类型 */
  dictType?: string;
  /** 自定义渲染函数 */
  render?: (value: any) => any;
}

/**
 * 详情容器属性
 */
export interface DetailContainerProps {
  /** 数据对象 */
  data?: Record<string, any>;
  /** 详情项配置 */
  items?: DetailItem[];
  /** 标题 */
  title?: string;
  /** 列数 */
  column?: number;
  /** Descriptions 组件的其他属性 */
  descriptionsProps?: Record<string, any>;
}

/**
 * 搜索容器属性
 */
export interface SearchContainerProps {
  /** 表单数据 */
  modelValue?: Record<string, any>;
  /** 表单属性 */
  formProps?: Record<string, any>;
  /** 是否显示操作按钮 */
  showActions?: boolean;
  /** 是否显示展开/收起按钮 */
  showCollapse?: boolean;
  /** 默认是否收起 */
  defaultCollapsed?: boolean;
}

/**
 * 页面容器属性
 */
export interface PageContainerProps {
  /** 页面标题 */
  title?: string;
}

/**
 * 导出所有组件类型
 */
export type {
  CountCardProps,
  DetailItem,
  DetailContainerProps,
  SearchContainerProps,
  PageContainerProps,
};
