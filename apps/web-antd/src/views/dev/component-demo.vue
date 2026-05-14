<template>
  <PageContainer title="UI 组件库演示">
    <!-- 统计卡片演示 -->
    <a-card title="CountCard - 统计卡片" style="margin-bottom: 16px">
      <a-row :gutter="16">
        <a-col :span="6">
          <CountCard
            title="总用户数"
            :value="1234"
            subtitle="较昨日 +12%"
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
          </CountCard>
        </a-col>
        <a-col :span="6">
          <CountCard
            title="访问量"
            :value="98765"
            hoverable
          >
            <template #footer>
              <a>查看详情 ></a>
            </template>
          </CountCard>
        </a-col>
        <a-col :span="6">
          <CountCard
            title="转化率"
            :value="68.5"
            suffix="%"
            value-color="#52c41a"
            hoverable
          />
        </a-col>
      </a-row>
    </a-card>

    <!-- 搜索容器演示 -->
    <a-card title="SearchContainer - 搜索容器" style="margin-bottom: 16px">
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
        <a-col :span="6">
          <a-form-item label="创建时间" name="createTime">
            <a-date-picker v-model:value="searchForm.createTime" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="部门" name="deptId">
            <a-tree-select
              v-model:value="searchForm.deptId"
              placeholder="请选择部门"
              style="width: 100%"
            />
          </a-form-item>
        </a-col>
      </SearchContainer>
    </a-card>

    <!-- 详情容器演示 -->
    <a-card title="DetailContainer - 详情容器" style="margin-bottom: 16px">
      <DetailContainer
        title="用户信息"
        :data="userData"
        :items="detailItems"
        :column="3"
      />
    </a-card>

    <!-- GhostButton 演示 -->
    <a-card title="GhostButton - 幽灵按钮">
      <a-space>
        <GhostButton @click="handleClick">编辑</GhostButton>
        <GhostButton danger @click="handleClick">删除</GhostButton>
        <GhostButton type="primary" @click="handleClick">查看</GhostButton>
      </a-space>
    </a-card>
  </PageContainer>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { message } from 'ant-design-vue';
import dayjs from 'dayjs';
import {
  PageContainer,
  SearchContainer,
  DetailContainer,
  CountCard,
  GhostButton,
} from '@/components';
import type { DetailItem } from '@/components';

// 搜索表单
const searchForm = ref({
  username: '',
  status: undefined,
  createTime: null,
  deptId: undefined,
});

// 用户数据
const userData = ref({
  username: 'admin',
  nickname: '管理员',
  email: 'admin@example.com',
  phone: '13800138000',
  status: '1',
  createTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  updateTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
});

// 详情项配置
const detailItems: DetailItem[] = [
  { field: 'username', label: '用户名' },
  { field: 'nickname', label: '昵称' },
  { field: 'email', label: '邮箱' },
  { field: 'phone', label: '手机号' },
  { field: 'status', label: '状态', dictType: 'sys_normal_disable' },
  { field: 'createTime', label: '创建时间' },
];

// 事件处理
const handleSearch = (values: any) => {
  message.success('执行搜索');
  console.log('搜索条件:', values);
};

const handleReset = () => {
  message.info('重置搜索条件');
  console.log('重置');
};

const handleClick = () => {
  message.info('按钮点击');
};
</script>
