<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { EduAiAPI } from '#/api/edu/ai';
import { ReviewItemAPI } from '#/api/edu/reviewItem';

const reviewItems = ref<any[]>([]);
const reviewItemId = ref<string | undefined>();
const question = ref('');
const myAnswer = ref('');
const correctAnswer = ref('');
const loading = ref(false);
const result = ref<Record<string, any> | null>(null);
const history = ref<any[]>([]);

const SOURCE_TEXT: Record<string, string> = {
  code: '编程诊断',
  exercise: '练习',
  homework: '作业',
  quiz: '测验',
  training: '实训',
};

onMounted(async () => {
  const page = await ReviewItemAPI.getList({ pageNum: 1, pageSize: 50, status: 0 }).catch(() => null);
  reviewItems.value = page?.rows || [];
  const records = await EduAiAPI.records({ pageNum: 1, pageSize: 10, type: 'explain' }).catch(() => null);
  history.value = records?.rows || [];
});

async function run() {
  if (!reviewItemId.value && !question.value.trim()) return;
  loading.value = true;
  result.value = null;
  try {
    result.value = await EduAiAPI.explain({
      correctAnswer: correctAnswer.value || undefined,
      myAnswer: myAnswer.value || undefined,
      question: question.value || undefined,
      reviewItemId: reviewItemId.value,
    });
    const records = await EduAiAPI.records({ pageNum: 1, pageSize: 10, type: 'explain' });
    history.value = records?.rows || [];
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <a-card title="输入问题" size="small">
          <div class="flex flex-col gap-3">
            <a-select
              v-model:value="reviewItemId"
              allow-clear
              placeholder="选择一条未掌握的复盘项（自动带入错因）"
              :options="reviewItems.map((r) => ({
                label: `${SOURCE_TEXT[r.sourceType] || '练习'} · ${r.analysis || r.wrongAnswer || '复盘项'} #${r.id}`,
                value: String(r.id),
              }))"
            />
            <div class="text-center text-xs text-gray-400">—— 或者直接描述 ——</div>
            <a-textarea v-model:value="question" :rows="2" placeholder="题目或问题描述" />
            <a-textarea v-model:value="myAnswer" :rows="2" placeholder="你的作答 / 代码（选填）" />
            <a-textarea v-model:value="correctAnswer" :rows="2" placeholder="参考答案（选填）" />
            <a-button type="primary" block :loading="loading" @click="run">开始归因</a-button>
          </div>
        </a-card>

        <a-card title="最近记录" size="small" class="mt-4">
          <div class="flex flex-col gap-2">
            <div v-for="h in history" :key="h.id" class="rounded bg-gray-50 p-2 text-xs">
              <div class="text-gray-400">{{ h.createTime }}</div>
              <div class="line-clamp-2">{{ h.answer }}</div>
            </div>
            <a-empty v-if="history.length === 0" description="暂无记录" />
          </div>
        </a-card>
      </div>

      <a-card title="归因与讲解" size="small">
        <div v-if="result" class="flex flex-col gap-3">
          <a-alert type="warning" show-icon :message="`根因：${result.rootCause}`" />
          <div class="text-sm text-gray-500">可能的错误认知：{{ result.misconception }}</div>
          <a-divider orientation="left" plain>讲解</a-divider>
          <div class="whitespace-pre-wrap text-sm">{{ result.explanation }}</div>
          <a-divider orientation="left" plain>建议步骤</a-divider>
          <ol class="list-decimal pl-5 text-sm">
            <li v-for="(s, i) in result.steps || []" :key="i">{{ s }}</li>
          </ol>
          <a-divider orientation="left" plain>需要补的知识点</a-divider>
          <div class="flex flex-wrap gap-1">
            <a-tag v-for="(k, i) in result.knowledgePoints || []" :key="i" color="blue">{{ k }}</a-tag>
          </div>
          <a-divider orientation="left" plain>变式练习</a-divider>
          <div class="rounded bg-blue-50 p-3 text-sm">{{ result.exercise }}</div>
        </div>
        <a-empty v-else description="选择复盘项或描述问题后开始" />
      </a-card>
    </div>
  </Page>
</template>
