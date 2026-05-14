# UI 组件库使用指南

## 组件列表

### 全局组件

- **GhostButton**: 表格操作列专用按钮

### 业务组件

#### 图片处理
- **CropperAvatar**: 头像裁剪组件
- **CropperImage**: 图片裁剪组件

#### 数据展示
- **Description**: 描述列表组件
- **DictTag**: 字典标签组件
- **OptionsTag**: 选项标签组件
- **TableSwitch**: 表格开关组件

#### 表单相关
- **Tinymce**: 富文本编辑器
- **FileUpload**: 文件上传组件
- **ImageUpload**: 图片上传组件

#### 树形结构
- **MenuSelectTable**: 菜单选择表格
- **TreeSelectPanel**: 树形选择面板

#### 租户切换
- **TenantToggle**: 租户切换组件

### 布局组件（新增）

#### PageContainer - 页面容器
提供标准的页面布局结构，包含头部、内容区和底部。

```vue
<template>
  <PageContainer title="页面标题">
    <template #extra>
      <a-button type="primary">操作按钮</a-button>
    </template>
    
    <p>页面内容</p>
    
    <template #footer>
      <a-space>
        <a-button>取消</a-button>
        <a-button type="primary">确定</a-button>
      </a-space>
    </template>
  </PageContainer>
</template>

<script setup lang="ts">
import { PageContainer } from '@/components';
</script>
```

#### SearchContainer - 搜索容器
提供统一的搜索表单布局，支持展开/收起功能。

```vue
<template>
  <SearchContainer 
    v-model="searchForm"
    @search="handleSearch"
    @reset="handleReset"
  >
    <a-col :span="8">
      <a-form-item label="用户名" name="username">
        <a-input v-model:value="searchForm.username" placeholder="请输入用户名" />
      </a-form-item>
    </a-col>
    
    <a-col :span="8">
      <a-form-item label="状态" name="status">
        <a-select v-model:value="searchForm.status" placeholder="请选择状态">
          <a-select-option value="1">启用</a-select-option>
          <a-select-option value="0">禁用</a-select-option>
        </a-select>
      </a-form-item>
    </a-col>
  </SearchContainer>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { SearchContainer } from '@/components';

const searchForm = ref({
  username: '',
  status: undefined,
});

const handleSearch = (values: any) => {
  console.log('搜索条件:', values);
};

const handleReset = () => {
  console.log('重置搜索');
};
</script>
```

#### DetailContainer - 详情容器
用于展示数据详情，支持字典标签和自定义渲染。

```vue
<template>
  <DetailContainer
    title="用户信息"
    :data="userData"
    :items="detailItems"
    :column="2"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { DetailContainer } from '@/components';
import type { DetailItem } from '@/components';

const userData = ref({
  username: 'admin',
  nickname: '管理员',
  status: '1',
  createTime: '2024-01-01 12:00:00',
});

const detailItems: DetailItem[] = [
  { field: 'username', label: '用户名' },
  { field: 'nickname', label: '昵称' },
  { field: 'status', label: '状态', dictType: 'sys_normal_disable' },
  { field: 'createTime', label: '创建时间' },
];
</script>
```

### 展示组件（新增）

#### CountCard - 统计卡片
用于展示统计数据，支持图标、副标题等。

```vue
<template>
  <a-row :gutter="16">
    <a-col :span="6">
      <CountCard
        title="总用户数"
        :value="1234"
        subtitle="较昨日 +12%"
        :icon="UserOutlined"
        value-color="#1890ff"
        hoverable
      />
    </a-col>
    
    <a-col :span="6">
      <CountCard
        title="订单数量"
        :value="5678"
        prefix="¥"
        suffix="/天"
        hoverable
      >
        <template #extra>
          <a-tag color="green">今日</a-tag>
        </template>
        <template #footer>
          <a>查看详情 ></a>
        </template>
      </CountCard>
    </a-col>
  </a-row>
</template>

<script setup lang="ts">
import { UserOutlined } from '@ant-design/icons-vue';
import { CountCard } from '@/components';
</script>
```

## 完整使用示例

```vue
<template>
  <PageContainer title="用户管理">
    <!-- 搜索区域 -->
    <SearchContainer
      v-model="searchForm"
      @search="handleSearch"
      @reset="handleReset"
    >
      <a-col :span="6">
        <a-form-item label="用户名" name="username">
          <a-input v-model:value="searchForm.username" placeholder="请输入用户名" />
        </a-form-item>
      </a-col>
      
      <a-col :span="6">
        <a-form-item label="状态" name="status">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态">
            <a-select-option value="1">启用</a-select-option>
            <a-select-option value="0">禁用</a-select-option>
          </a-select>
        </a-form-item>
      </a-col>
    </SearchContainer>
    
    <!-- 统计卡片 -->
    <a-row :gutter="16" style="margin-bottom: 16px">
      <a-col :span="6">
        <CountCard
          title="总用户数"
          :value="total"
          :icon="UserOutlined"
          hoverable
        />
      </a-col>
    </a-row>
    
    <!-- 表格区域 -->
    <a-table :data-source="dataSource" :columns="columns">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <DictTag :value="record.status" dict-type="sys_normal_disable" />
        </template>
        
        <template v-if="column.key === 'action'">
          <GhostButton @click="handleEdit(record)">编辑</GhostButton>
          <GhostButton danger @click="handleDelete(record)">删除</GhostButton>
        </template>
      </template>
    </a-table>
  </PageContainer>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { UserOutlined } from '@ant-design/icons-vue';
import { 
  PageContainer, 
  SearchContainer, 
  CountCard, 
  DictTag, 
  GhostButton 
} from '@/components';

const searchForm = ref({
  username: '',
  status: undefined,
});

const total = ref(1234);
const dataSource = ref([]);
const columns = ref([
  { title: '用户名', dataIndex: 'username', key: 'username' },
  { title: '状态', dataIndex: 'status', key: 'status' },
  { title: '操作', key: 'action' },
]);

const handleSearch = (values: any) => {
  console.log('搜索:', values);
};

const handleReset = () => {
  console.log('重置');
};

const handleEdit = (record: any) => {
  console.log('编辑:', record);
};

const handleDelete = (record: any) => {
  console.log('删除:', record);
};
</script>
```

## 注意事项

1. 所有组件都支持从 `@/components` 统一导入
2. 组件内部已处理好样式和主题适配
3. 使用 CSS 变量实现主题切换，确保在全局样式中定义好相关变量
4. 部分组件依赖 Ant Design Vue 组件，请确保已正确安装

