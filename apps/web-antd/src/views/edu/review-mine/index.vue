<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { ReviewItemAPI } from '#/api/edu/reviewItem';

const SOURCE_TEXT: Record<string, string> = {
  homework: '作业',
  question: '练习题',
  training: '实训',
};

const loading = ref(false);
const rows = ref<ReviewItemAPI.ReviewItem[]>([]);
const total = ref(0);
const stats = ref<ReviewItemAPI.ReviewStats>();
const query = reactive({
  pageNum: 1,
  pageSize: 10,
  status: undefined as number | undefined,
  sourceType: undefined as string | undefined,
});

onMounted(async () => {
  await load();
  loadStats();
});

async function load() {
  loading.value = true;
  try {
    const res = await ReviewItemAPI.getList(query);
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    stats.value = await ReviewItemAPI.getMyStats();
  } catch {
    stats.value = undefined;
  }
}

function resetQuery() {
  query.status = undefined;
  query.sourceType = undefined;
  query.pageNum = 1;
  load();
}

function onTableChange(pagination: any) {
  query.pageNum = pagination.current;
  query.pageSize = pagination.pageSize;
  load();
}

const pendingCount = computed(() => stats.value?.pending ?? 0);

const weakPoints = computed(() => (stats.value?.weakPoints || []).filter((i) => i.pending > 0));

// ===== 解析抽屉 =====
const drawerOpen = ref(false);
const current = ref<Partial<ReviewItemAPI.ReviewItem>>({});

function openDetail(row: ReviewItemAPI.ReviewItem) {
  current.value = row;
  drawerOpen.value = true;
}

async function markMaster(row: ReviewItemAPI.ReviewItem) {
  await ReviewItemAPI.master(row.id!);
  await load();
  loadStats();
}

function fmtTime(value?: string) {
  if (!value) return '-';
  return new Date(value).toLocaleString('zh-CN', { hour12: false });
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="flex flex-col gap-3">
      <div class="grid grid-cols-3 gap-3">
        <a-card size="small">
          <a-statistic title="待补强" :value="pendingCount" :value-style="{ color: '#cf1322' }" />
        </a-card>
        <a-card size="small">
          <a-statistic title="已掌握" :value="stats?.mastered ?? 0" :value-style="{ color: '#389e0d' }" />
        </a-card>
        <a-card size="small">
          <a-statistic title="掌握率" :value="stats?.masteryRate ?? 0" suffix="%" />
        </a-card>
      </div>

      <a-card size="small" title="按知识点归档">
        <div v-if="weakPoints.length === 0" class="text-gray-400">暂无薄弱知识点</div>
        <div v-else class="flex flex-wrap gap-2">
          <a-tag v-for="wp in weakPoints" :key="wp.knowledgePointId" color="orange">
            {{ wp.knowledgePointName }}（待补强 {{ wp.pending }}）
          </a-tag>
        </div>
      </a-card>

      <a-card size="small">
        <div class="mb-3 flex items-center gap-2">
          <a-select
            v-model:value="query.sourceType"
            allow-clear
            placeholder="来源"
            style="width: 140px"
            :options="[
              { label: '练习题', value: 'question' },
              { label: '作业', value: 'homework' },
              { label: '实训', value: 'training' },
            ]"
            @change="load"
          />
          <a-select
            v-model:value="query.status"
            allow-clear
            placeholder="状态"
            style="width: 140px"
            :options="[
              { label: '待补强', value: 0 },
              { label: '已掌握', value: 1 },
            ]"
            @change="load"
          />
          <a-button @click="resetQuery">重置</a-button>
        </div>

        <a-table
          :data-source="rows"
          :loading="loading"
          row-key="id"
          size="middle"
          :pagination="{
            current: query.pageNum,
            pageSize: query.pageSize,
            total,
            showSizeChanger: true,
          }"
          :columns="[
            { title: '知识点', key: 'kp', width: 160, ellipsis: true },
            { title: '来源', key: 'src', width: 100, align: 'center' },
            { title: '我的作答', dataIndex: 'wrongAnswer', ellipsis: true },
            { title: '状态', key: 'st', width: 90, align: 'center' },
            { title: '归档时间', key: 'ct', width: 160 },
            { title: '操作', key: 'action', width: 150, align: 'center' },
          ]"
          @change="onTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'kp'">
              {{ record.knowledgePointId ? `#${record.knowledgePointId}` : '未关联' }}
            </template>
            <template v-else-if="column.key === 'src'">
              <a-tag>{{ SOURCE_TEXT[record.sourceType] || record.sourceType }}</a-tag>
            </template>
            <template v-else-if="column.key === 'st'">
              <a-tag v-if="record.status === 1" color="success">已掌握</a-tag>
              <a-tag v-else color="warning">待补强</a-tag>
            </template>
            <template v-else-if="column.key === 'ct'">
              {{ fmtTime(record.createTime) }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button type="link" size="small" @click="openDetail(record)">看解析</a-button>
              <a-button
                v-if="record.status !== 1"
                type="link"
                size="small"
                @click="markMaster(record)"
              >
                标记掌握
              </a-button>
            </template>
          </template>
        </a-table>
      </a-card>
    </div>

    <a-drawer v-model:open="drawerOpen" title="复盘详情" width="520">
      <a-descriptions :column="1" size="small" bordered>
        <a-descriptions-item label="来源">
          {{ SOURCE_TEXT[current.sourceType || ''] || current.sourceType }}
        </a-descriptions-item>
        <a-descriptions-item label="知识点">
          {{ current.knowledgePointId ? `#${current.knowledgePointId}` : '未关联' }}
        </a-descriptions-item>
        <a-descriptions-item label="我的作答">
          <pre class="whitespace-pre-wrap">{{ current.wrongAnswer || '-' }}</pre>
        </a-descriptions-item>
        <a-descriptions-item label="参考答案">
          <pre class="whitespace-pre-wrap">{{ current.correctAnswer || '-' }}</pre>
        </a-descriptions-item>
        <a-descriptions-item label="解析">
          <pre class="whitespace-pre-wrap">{{ current.analysis || '暂无解析' }}</pre>
        </a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag v-if="current.status === 1" color="success">
            已掌握 {{ fmtTime(current.masteredTime) }}
          </a-tag>
          <a-tag v-else color="warning">待补强</a-tag>
        </a-descriptions-item>
      </a-descriptions>
    </a-drawer>
  </Page>
</template>
