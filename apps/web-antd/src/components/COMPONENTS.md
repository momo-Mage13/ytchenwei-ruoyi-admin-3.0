# UI 组件库清单

## 📦 组件分类

### 🎯 全局组件 (Global Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| GhostButton | `./global/button` | 表格操作列专用按钮 | ✅ 已完成 |

### 🖼️ 图片处理组件 (Image Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| CropperAvatar | `./cropper` | 头像裁剪组件 | ✅ 已完成 |
| CropperImage | `./cropper` | 图片裁剪组件 | ✅ 已完成 |

### 📊 数据展示组件 (Data Display)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| Description | `./description` | 描述列表组件 | ✅ 已完成 |
| DictTag | `./dict` | 字典标签组件 | ✅ 已完成 |
| OptionsTag | `./table` | 选项标签组件 | ✅ 已完成 |
| TableSwitch | `./table` | 表格开关组件 | ✅ 已完成 |
| CountCard | `./count-card` | 统计卡片组件 | ✨ 新增 |

### 📝 表单组件 (Form Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| Tinymce | `./tinymce` | 富文本编辑器 | ✅ 已完成 |
| FileUpload | `./upload` | 文件上传组件 | ✅ 已完成 |
| ImageUpload | `./upload` | 图片上传组件 | ✅ 已完成 |
| SearchContainer | `./search-container` | 搜索容器组件 | ✨ 新增 |

### 🌳 树形组件 (Tree Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| MenuSelectTable | `./tree` | 菜单选择表格 | ✅ 已完成 |
| TreeSelectPanel | `./tree` | 树形选择面板 | ✅ 已完成 |

### 🏢 业务组件 (Business Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| TenantToggle | `./tenant-toggle` | 租户切换组件 | ✅ 已完成 |

### 📐 布局组件 (Layout Components)

| 组件名 | 路径 | 说明 | 状态 |
|--------|------|------|------|
| PageContainer | `./page-container` | 页面容器组件 | ✨ 新增 |
| DetailContainer | `./detail-container` | 详情容器组件 | ✨ 新增 |

---

## 🚀 快速开始

### 导入方式

```typescript
// 统一导入（推荐）
import { 
  PageContainer, 
  SearchContainer, 
  CountCard,
  GhostButton 
} from '@/components';

// 单独导入
import { PageContainer } from '@/components/page-container';
import { CountCard } from '@/components/count-card';
```

### 类型导入

```typescript
import type { 
  DetailItem,
  CountCardProps,
  SearchContainerProps 
} from '@/components';
```

---

## 📋 待开发组件

以下是计划中但尚未实现的组件：

### 🔲 反馈组件 (Feedback)
- [ ] Loading - 加载状态组件
- [ ] Empty - 空状态组件
- [ ] Result - 结果展示组件

### 📱 导航组件 (Navigation)
- [ ] Breadcrumb - 面包屑导航
- [ ] Pagination - 分页组件增强版
- [ ] Steps - 步骤条组件

### 💬 数据录入 (Data Entry)
- [ ] RichSelector - 富选择器组件
- [ ] CodeEditor - 代码编辑器
- [ ] ColorPicker - 颜色选择器

### 📈 图表组件 (Charts)
- [ ] ChartCard - 图表卡片
- [ ] Trend - 趋势标记
- [ ] Field - 数据字段

### 🎨 其他组件 (Others)
- [ ] IconPicker - 图标选择器
- [ ] ErrorBoundary - 错误边界组件
- [ ] Watermark - 水印组件

---

## 📖 使用文档

详细的使用文档请查看：[README.md](./README.md)

演示页面：`/dev/component-demo`

---

## 🔧 开发规范

### 组件结构
```
component-name/
├── src/
│   ├── component-name.vue    # 组件主文件
│   └── types.ts              # 类型定义（可选）
├── index.ts                  # 导出文件
└── README.md                 # 组件文档（可选）
```

### 命名规范
- 组件文件名：kebab-case（短横线命名）
- 组件名称：PascalCase（大驼峰命名）
- 导出名称：与组件名称保持一致

### 代码规范
1. 使用 `<script setup lang="ts">` 语法
2. 必须添加 `defineOptions({ name: 'ComponentName' })`
3. Props 必须定义类型和默认值
4. 添加必要的注释说明
5. 样式使用 scoped 避免污染

### 导出规范
```typescript
// index.ts
export { default as ComponentName } from './src/component-name.vue';
export type { ComponentProps } from './src/types';
```

---

## 📝 更新日志

### 2026-04-22
- ✨ 新增 PageContainer 页面容器组件
- ✨ 新增 SearchContainer 搜索容器组件
- ✨ 新增 DetailContainer 详情容器组件
- ✨ 新增 CountCard 统计卡片组件
- ✨ 创建统一的组件导出文件 `index.ts`
- ✨ 添加完整的 TypeScript 类型定义
- 📝 编写组件使用文档和示例
- 🎨 创建组件演示页面

---

## 💡 建议与反馈

如有组件需求或改进建议，请提交 Issue 或联系开发团队。
