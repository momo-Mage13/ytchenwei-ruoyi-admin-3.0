<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { ProjectAPI } from '#/api/edu/project';

const tab = ref<'received' | 'given'>('given');
const rows = ref<ProjectAPI.PeerReview[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);

async function load() {
  loading.value = true;
  try {
    const res = await ProjectAPI.getReviews({ ...query, given: tab.value === 'given' });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await load();
  await loadTargets();
});

// 发起评审
const open = ref(false);
const myProjects = ref<ProjectAPI.Project[]>([]);
const projectId = ref<string | undefined>();
const teammates = ref<ProjectAPI.Member[]>([]);
const deliverables = ref<ProjectAPI.Deliverable[]>([]);
const form = reactive({
  comment: '',
  deliverableId: undefined as string | undefined,
  items: [
    { comment: '', criterion: '完整性', score: 80 },
    { comment: '', criterion: '规范性', score: 80 },
    { comment: '', criterion: '创新性', score: 80 },
  ],
  overallScore: 80,
  revieweeId: undefined as string | undefined,
});

async function loadTargets() {
  const res = await ProjectAPI.getList({ pageNum: 1, pageSize: 50 });
  myProjects.value = (res.rows || []).filter((p) => p.joined);
}

async function onProjectChange() {
  const detail = await ProjectAPI.getDetail(projectId.value!);
  teammates.value = detail.members || [];
  deliverables.value = detail.deliverables || [];
  form.revieweeId = undefined;
  form.deliverableId = undefined;
}

function calcOverall() {
  const scores = form.items.map((i) => Number(i.score) || 0);
  form.overallScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

async function submit() {
  calcOverall();
  await ProjectAPI.submitReview({
    comment: form.comment,
    deliverableId: form.deliverableId,
    items: form.items,
    overallScore: form.overallScore,
    projectId: projectId.value!,
    revieweeId: form.revieweeId!,
  });
  open.value = false;
  await load();
}

const detailOpen = ref(false);
const current = ref<Partial<ProjectAPI.PeerReview>>({});

function viewDetail(r: ProjectAPI.PeerReview) {
  current.value = r;
  detailOpen.value = true;
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-3 flex items-center justify-between">
      <a-radio-group v-model:value="tab" @change="load">
        <a-radio-button value="given">我给出的评审</a-radio-button>
        <a-radio-button value="received">我收到的评审</a-radio-button>
      </a-radio-group>
      <a-button type="primary" @click="open = true">发起评审</a-button>
    </div>

    <a-alert
      class="mb-3"
      type="info"
      show-icon
      message="同伴评审按「完整性 / 规范性 / 创新性」三项打分，总评取三项平均。请只评审同团队成员，不能评审自己。"
    />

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
        { title: '项目', dataIndex: 'projectName' },
        { title: tab === 'given' ? '被评审人' : '评审人', key: 'who', width: 110 },
        { title: '成果', dataIndex: 'deliverableTitle', width: 180 },
        { title: '总评', key: 'score', width: 80, align: 'center' },
        { title: '时间', dataIndex: 'createTime', width: 170 },
        { title: '操作', key: 'action', width: 80, align: 'center' },
      ]"
      @change="(p: any) => { query.pageNum = p.current; query.pageSize = p.pageSize; load(); }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'who'">
          {{ tab === 'given' ? record.revieweeName : record.reviewerName }}
        </template>
        <template v-else-if="column.key === 'score'">
          <span class="font-medium text-orange-500">{{ record.overallScore ?? '—' }}</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="viewDetail(record)">查看</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="open" title="发起同伴评审" width="600px" @ok="submit">
      <div class="flex flex-col gap-3">
        <a-select
          v-model:value="projectId"
          placeholder="选择你所在的项目"
          :options="myProjects.map((p) => ({ label: p.name, value: String(p.id) }))"
          @change="onProjectChange"
        />
        <a-select
          v-model:value="form.revieweeId"
          placeholder="选择被评审的团队成员"
          :options="teammates.map((m) => ({ label: m.studentName + (m.role === 'leader' ? '（组长）' : ''), value: String(m.studentId) }))"
        />
        <a-select
          v-model:value="form.deliverableId"
          allow-clear
          placeholder="针对某份成果（选填）"
          :options="deliverables.map((d) => ({ label: d.title, value: String(d.id) }))"
        />
        <a-divider orientation="left" plain>分项评分（0-100）</a-divider>
        <div v-for="it in form.items" :key="it.criterion" class="flex items-center gap-3">
          <span class="w-60px shrink-0">{{ it.criterion }}</span>
          <a-input-number v-model:value="it.score" :min="0" :max="100" style="width: 100px" @change="calcOverall" />
          <a-input v-model:value="it.comment" placeholder="分项意见（选填）" class="flex-1" />
        </div>
        <div class="text-right text-sm">总评：<b class="text-orange-500">{{ form.overallScore }}</b></div>
        <a-textarea v-model:value="form.comment" :rows="3" placeholder="总体意见：做得好的地方、需要改进的地方" />
      </div>
    </a-modal>

    <a-drawer v-model:open="detailOpen" title="评审详情" width="min(520px, 92vw)">
      <div class="mb-2 text-sm text-gray-500">
        {{ current.reviewerName }} 评审 {{ current.revieweeName }} · {{ current.projectName }}
      </div>
      <div class="mb-3 text-2xl font-medium text-orange-500">{{ current.overallScore ?? '—' }} 分</div>
      <div class="flex flex-col gap-2">
        <div v-for="it in current.items || []" :key="it.criterion" class="flex items-center gap-3 rounded bg-gray-50 p-2 text-sm">
          <span class="w-60px">{{ it.criterion }}</span>
          <b>{{ it.score }}</b>
          <span class="text-gray-500">{{ it.comment }}</span>
        </div>
      </div>
      <a-divider orientation="left" plain>总体意见</a-divider>
      <div class="whitespace-pre-wrap text-sm">{{ current.comment || '—' }}</div>
    </a-drawer>
  </Page>
</template>
