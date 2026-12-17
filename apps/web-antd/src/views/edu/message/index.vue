<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { MessageAPI } from '#/api/edu/message';

const activeTab = ref<'notify' | 'todo'>('notify');
const loading = ref(false);

const notifyRows = ref<MessageAPI.Notification[]>([]);
const notifyTotal = ref(0);
const unread = ref(0);
const notifyQuery = reactive({ pageNum: 1, pageSize: 10, isRead: undefined as number | undefined });

const todoRows = ref<MessageAPI.Todo[]>([]);
const todoTotal = ref(0);
const todoSummary = ref<MessageAPI.TodoSummary>({ dueToday: 0, overdue: 0, pendingCount: 0 });
const todoQuery = reactive({ pageNum: 1, pageSize: 10, status: undefined as number | undefined });

onMounted(() => {
  loadNotify();
  loadTodo();
  loadSummary();
});

async function loadNotify() {
  loading.value = true;
  try {
    const res = await MessageAPI.notificationPage(notifyQuery);
    notifyRows.value = res.rows || [];
    notifyTotal.value = res.total || 0;
    unread.value = await MessageAPI.unreadCount();
  } finally {
    loading.value = false;
  }
}

async function loadTodo() {
  const res = await MessageAPI.todoPage(todoQuery);
  todoRows.value = res.rows || [];
  todoTotal.value = res.total || 0;
}

async function loadSummary() {
  try {
    todoSummary.value = await MessageAPI.todoSummary();
  } catch {
    todoSummary.value = { dueToday: 0, overdue: 0, pendingCount: 0 };
  }
}

function onNotifyChange(pagination: any) {
  notifyQuery.pageNum = pagination.current;
  notifyQuery.pageSize = pagination.pageSize;
  loadNotify();
}

function onTodoChange(pagination: any) {
  todoQuery.pageNum = pagination.current;
  todoQuery.pageSize = pagination.pageSize;
  loadTodo();
}

async function readOne(row: MessageAPI.Notification) {
  if (row.isRead === 1) return;
  await MessageAPI.markRead([row.id]);
  await loadNotify();
}

async function readAll() {
  await MessageAPI.markAllRead();
  await loadNotify();
}

// 新建待办
const addOpen = ref(false);
const addForm = reactive<{ title: string; dueTime: any; bizType: string }>({
  bizType: 'custom',
  dueTime: undefined,
  title: '',
});

async function submitAdd() {
  await MessageAPI.addTodo({
    bizType: addForm.bizType,
    dueTime: addForm.dueTime ? new Date(addForm.dueTime).toISOString() : undefined,
    title: addForm.title,
  });
  addOpen.value = false;
  addForm.title = '';
  addForm.dueTime = undefined;
  await Promise.all([loadTodo(), loadSummary()]);
}

async function complete(row: MessageAPI.Todo) {
  await MessageAPI.completeTodo(row.id!);
  await Promise.all([loadTodo(), loadSummary()]);
}

async function reopen(row: MessageAPI.Todo) {
  await MessageAPI.reopenTodo(row.id!);
  await Promise.all([loadTodo(), loadSummary()]);
}

const pendingCount = computed(() => todoSummary.value.pendingCount);

function fmtTime(value?: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-';
}

function dueText(value?: string) {
  if (!value) return { color: '', text: '无截止' };
  const ms = new Date(value).getTime() - Date.now();
  const days = Math.ceil(ms / 86_400_000);
  if (days < 0) return { color: 'red', text: `已逾期${-days}天` };
  if (days === 0) return { color: 'orange', text: '今天截止' };
  return { color: days <= 3 ? 'orange' : '', text: `剩${days}天` };
}

const PRIORITY_TEXT = { 1: '低', 2: '中', 3: '高' } as Record<number, string>;
const PRIORITY_COLOR = { 1: 'default', 2: 'blue', 3: 'red' } as Record<number, string>;
</script>

<template>
  <Page :auto-content-height="true">
    <a-tabs v-model:active-key="activeTab">
      <a-tab-pane key="notify">
        <template #tab>
          消息通知
          <a-badge v-if="unread > 0" :count="unread" class="ml-1" />
        </template>

        <div class="mb-3 flex justify-end">
          <a-button :disabled="unread === 0" @click="readAll">全部标记已读</a-button>
        </div>

        <a-table
          :data-source="notifyRows"
          :loading="loading"
          row-key="id"
          size="middle"
          :pagination="{
            current: notifyQuery.pageNum,
            pageSize: notifyQuery.pageSize,
            total: notifyTotal,
            showSizeChanger: true,
          }"
          :columns="[
            { title: '标题', key: 'title' },
            { title: '类型', key: 'biz', width: 100, align: 'center' },
            { title: '时间', key: 'ct', width: 170 },
            { title: '状态', key: 'st', width: 90, align: 'center' },
            { title: '操作', key: 'action', width: 100, align: 'center' },
          ]"
          @change="onNotifyChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'title'">
              <div :class="record.isRead === 1 ? 'text-gray-500' : 'font-medium'">
                {{ record.title }}
              </div>
              <div class="text-xs text-gray-400">{{ record.content }}</div>
            </template>
            <template v-else-if="column.key === 'biz'">
              <a-tag>{{ record.bizType || 'system' }}</a-tag>
            </template>
            <template v-else-if="column.key === 'ct'">
              {{ fmtTime(record.createTime) }}
            </template>
            <template v-else-if="column.key === 'st'">
              <a-tag v-if="record.isRead === 1">已读</a-tag>
              <a-tag v-else color="blue">未读</a-tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button
                v-if="record.isRead !== 1"
                type="link"
                size="small"
                @click="readOne(record)"
              >
                标记已读
              </a-button>
              <span v-else class="text-gray-300">—</span>
            </template>
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="todo">
        <template #tab>
          学业待办
          <a-badge :count="pendingCount" class="ml-1" color="#faad14" />
        </template>

        <div class="mb-3 grid grid-cols-3 gap-3">
          <a-card size="small">
            <a-statistic title="待办" :value="todoSummary.pendingCount" suffix="项" />
          </a-card>
          <a-card size="small">
            <a-statistic
              title="今日截止"
              :value="todoSummary.dueToday"
              suffix="项"
              :value-style="{ color: '#fa8c16' }"
            />
          </a-card>
          <a-card size="small">
            <a-statistic
              title="已逾期"
              :value="todoSummary.overdue"
              suffix="项"
              :value-style="{ color: '#cf1322' }"
            />
          </a-card>
        </div>

        <div class="mb-3 flex justify-between">
          <a-radio-group v-model:value="todoQuery.status" @change="loadTodo">
            <a-radio-button :value="undefined">全部</a-radio-button>
            <a-radio-button :value="0">待办</a-radio-button>
            <a-radio-button :value="1">已完成</a-radio-button>
          </a-radio-group>
          <a-button type="primary" @click="addOpen = true">新建待办</a-button>
        </div>

        <a-table
          :data-source="todoRows"
          :loading="loading"
          row-key="id"
          size="middle"
          :pagination="{
            current: todoQuery.pageNum,
            pageSize: todoQuery.pageSize,
            total: todoTotal,
            showSizeChanger: true,
          }"
          :columns="[
            { title: '待办事项', key: 'title' },
            { title: '优先级', key: 'pr', width: 90, align: 'center' },
            { title: '截止时间', key: 'due', width: 150 },
            { title: '状态', key: 'st', width: 100, align: 'center' },
            { title: '操作', key: 'action', width: 130, align: 'center' },
          ]"
          @change="onTodoChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'title'">
              <div :class="record.status === 1 ? 'text-gray-400 line-through' : ''">
                {{ record.title }}
              </div>
            </template>
            <template v-else-if="column.key === 'pr'">
              <a-tag :color="PRIORITY_COLOR[record.priority || 2]">
                {{ PRIORITY_TEXT[record.priority || 2] }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'due'">
              <span :style="{ color: dueText(record.dueTime).color || undefined }">
                {{ fmtTime(record.dueTime) }}
              </span>
              <div class="text-xs" :style="{ color: dueText(record.dueTime).color || '#999' }">
                {{ dueText(record.dueTime).text }}
              </div>
            </template>
            <template v-else-if="column.key === 'st'">
              <a-tag v-if="record.status === 1" color="success">已完成</a-tag>
              <a-tag v-else color="warning">待完成</a-tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button
                v-if="record.status !== 1"
                type="link"
                size="small"
                @click="complete(record)"
              >
                完成
              </a-button>
              <a-button v-else type="link" size="small" @click="reopen(record)">重开</a-button>
            </template>
          </template>
        </a-table>
      </a-tab-pane>
    </a-tabs>

    <a-modal v-model:open="addOpen" title="新建待办" @ok="submitAdd">
      <div class="flex flex-col gap-3">
        <a-input v-model:value="addForm.title" placeholder="待办内容" />
        <a-select
          v-model:value="addForm.bizType"
          :options="[
            { label: '自定义', value: 'custom' },
            { label: '作业', value: 'homework' },
            { label: '实训', value: 'training' },
            { label: '答疑', value: 'qa' },
          ]"
        />
        <a-date-picker v-model:value="addForm.dueTime" show-time style="width: 100%" />
      </div>
    </a-modal>
  </Page>
</template>
