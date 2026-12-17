<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { ProjectAPI } from '#/api/edu/project';

const rows = ref<ProjectAPI.Deliverable[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 12 });
const loading = ref(false);
const publicOnly = ref(true);
const typeFilter = ref<string | undefined>();

onMounted(load);

async function load() {
  loading.value = true;
  try {
    const res = await ProjectAPI.getDeliverables({
      ...query,
      publicOnly: publicOnly.value || undefined,
    });
    const list = res.rows || [];
    rows.value = typeFilter.value ? list.filter((d) => d.deliverableType === typeFilter.value) : list;
    total.value = typeFilter.value ? rows.value.length : res.total || 0;
  } finally {
    loading.value = false;
  }
}

const TYPE_TEXT: Record<string, string> = { code: '代码', report: '报告', work: '作品' };
const TYPE_COLOR: Record<string, string> = { code: 'geekblue', report: 'cyan', work: 'purple' };
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <a-radio-group v-model:value="typeFilter" @change="load">
        <a-radio-button :value="undefined">全部</a-radio-button>
        <a-radio-button value="work">作品</a-radio-button>
        <a-radio-button value="report">报告</a-radio-button>
        <a-radio-button value="code">代码</a-radio-button>
      </a-radio-group>
      <a-checkbox v-model:checked="publicOnly" @change="load">只看公开作品集</a-checkbox>
    </div>

    <a-spin :spinning="loading">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <a-card v-for="d in rows" :key="d.id" size="small" hoverable>
          <template #title>
            <span class="line-clamp-1">{{ d.title }}</span>
          </template>
          <template #extra>
            <a-tag :color="TYPE_COLOR[d.deliverableType] || 'default'">
              {{ TYPE_TEXT[d.deliverableType] || d.deliverableType }}
            </a-tag>
          </template>
          <div class="text-xs text-gray-400">
            {{ d.projectName || '项目' }} · {{ d.studentName }} · {{ d.createTime }}
          </div>
          <div class="mt-2 line-clamp-3 min-h-60px text-sm text-gray-600">
            {{ d.description || '暂无说明' }}
          </div>
          <div class="mt-2 flex items-center justify-between">
            <a-tag v-if="d.visibility === 1" color="green">公开作品集</a-tag>
            <a-tag v-else>课程内</a-tag>
            <span v-if="d.avgScore" class="text-sm text-orange-500">同伴评分 {{ d.avgScore }}</span>
          </div>
        </a-card>
      </div>
      <a-empty v-if="!loading && rows.length === 0" description="还没有公开的成果，去项目团队里上传一份吧" />
    </a-spin>

    <div class="mt-4 flex justify-end">
      <a-pagination
        v-model:current="query.pageNum"
        v-model:page-size="query.pageSize"
        :total="total"
        show-size-changer
        @change="load"
      />
    </div>
  </Page>
</template>
