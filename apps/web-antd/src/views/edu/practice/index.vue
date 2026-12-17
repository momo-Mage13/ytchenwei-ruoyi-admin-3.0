<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Select } from 'ant-design-vue';

import { ExerciseAPI } from '#/api/edu/exercise';
import { KnowledgePointAPI } from '#/api/edu/knowledgePoint';

import CodeEditor from '../components/CodeEditor.vue';
import { parseJudgeCases } from '../components/judge';
import { LANGUAGE_COLOR, languageLabel } from '../components/languages';

const questions = ref<any[]>([]);
const kps = ref<any[]>([]);
const kpId = ref<string | undefined>();
const loading = ref(false);
const stats = ref<any>({});
const courseId = ref<string>('');

onMounted(async () => {
  loading.value = true;
  try {
    const list = (await ExerciseAPI.practiceList()) || [];
    questions.value = list;
    courseId.value = String(list[0]?.courseId || '');
    if (courseId.value) {
      kps.value = (await KnowledgePointAPI.getAll(courseId.value)) || [];
    }
    stats.value = (await ExerciseAPI.myStats()) || {};
  } finally {
    loading.value = false;
  }
});

async function reload() {
  loading.value = true;
  try {
    questions.value =
      (await ExerciseAPI.practiceList(courseId.value || undefined, kpId.value)) || [];
  } finally {
    loading.value = false;
  }
}

function optionsOf(q: any): string[] {
  try {
    const arr = q.optionsJson ? JSON.parse(q.optionsJson) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

// ===== 单选作答 =====
const answers = ref<Record<string, string>>({});
const answerResults = ref<Record<string, any>>({});
const answering = ref<string>('');

async function doAnswer(q: any) {
  const selected = answers.value[q.id];
  if (!selected) {
    message.warning('请先选择答案');
    return;
  }
  answering.value = q.id;
  try {
    const r = await ExerciseAPI.answer({ questionId: String(q.id), answer: selected });
    answerResults.value[q.id] = r;
    stats.value = (await ExerciseAPI.myStats()) || {};
  } finally {
    answering.value = '';
  }
}

// ===== 编程题 =====
const codeMap = ref<Record<string, string>>({});
const proOpen = ref<Record<string, boolean>>({});
const proResults = ref<Record<string, any>>({});
const submittingQ = ref<string>('');

function judgeCases(sub: any) {
  return parseJudgeCases(sub?.judgeJson);
}

async function doSubmit(q: any) {
  const code = codeMap.value[q.id] ?? q.starterCode ?? '';
  if (!code.trim()) {
    message.warning('请编写代码后再提交');
    return;
  }
  submittingQ.value = q.id;
  try {
    const r = await ExerciseAPI.submit({
      courseId: String(q.courseId || courseId.value),
      questionId: String(q.id),
      code,
    });
    proResults.value[q.id] = r;
    stats.value = (await ExerciseAPI.myStats()) || {};
  } finally {
    submittingQ.value = '';
  }
}

</script>

<template>
  <Page :auto-content-height="true">
    <!-- 统计 + 筛选 -->
    <div class="mb-4 flex flex-wrap items-center gap-4">
      <a-tag color="blue">选择题 {{ stats.choiceCorrect ?? 0 }}/{{ stats.choiceAnswers ?? 0 }} 正确（{{ stats.choiceCorrectRate ?? 0 }}%）</a-tag>
      <a-tag color="green">编程题通过 {{ stats.codePassed ?? 0 }}/{{ stats.codeSubmissions ?? 0 }}</a-tag>
      <div class="ml-auto flex items-center gap-2">
        <span class="text-sm text-gray-500">知识点：</span>
        <Select
          v-model:value="kpId"
          allow-clear
          :options="kps.map((k) => ({ label: k.name, value: String(k.id) }))"
          style="width: 220px"
          placeholder="全部知识点"
          @change="reload()"
        />
      </div>
    </div>

    <a-spin :spinning="loading">
      <div class="space-y-4">
        <a-card v-for="q in questions" :key="q.id" size="small">
          <template #title>
            <a-tag :color="q.type === 1 ? 'blue' : 'purple'" class="mr-1">
              {{ q.type === 1 ? '单选题' : '编程题' }}
            </a-tag>
            <a-tag v-if="q.type === 2" :color="LANGUAGE_COLOR[q.language] || 'blue'" class="mr-1">
              {{ languageLabel(q.language) }}
            </a-tag>
            <span class="whitespace-pre-wrap text-sm font-normal">{{ q.title }}</span>
          </template>
          <template #extra>
            <a-tag>难度 {{ q.difficulty }}</a-tag>
          </template>

          <!-- 单选题 -->
          <template v-if="q.type === 1">
            <a-radio-group
              v-model:value="answers[q.id]"
              class="flex flex-col gap-2"
              :disabled="!!answerResults[q.id]"
            >
              <a-radio v-for="opt in optionsOf(q)" :key="opt" :value="opt" class="flex items-center">
                {{ opt }}
              </a-radio>
            </a-radio-group>
            <div class="mt-3 flex items-center gap-3">
              <a-button
                v-if="!answerResults[q.id]"
                type="primary"
                size="small"
                :loading="answering === q.id"
                @click="doAnswer(q)"
              >
                提交答案
              </a-button>
              <template v-else>
                <a-tag :color="answerResults[q.id].correct ? 'success' : 'error'" class="text-base">
                  {{ answerResults[q.id].correct ? '✓ 回答正确' : `✗ 正确答案：${answerResults[q.id].answer}` }}
                </a-tag>
              </template>
            </div>
            <a-alert
              v-if="answerResults[q.id] && !answerResults[q.id].correct"
              class="mt-2"
              :message="`解析：${answerResults[q.id].analysis || '-'}`"
              type="info"
              show-icon
            />
          </template>

          <!-- 编程题 -->
          <template v-else>
            <a-button
              v-if="!proOpen[q.id]"
              size="small"
              type="primary"
              ghost
              @click="proOpen[q.id] = true"
            >
              展开编程作答
            </a-button>
            <template v-else>
              <CodeEditor
                :model-value="codeMap[q.id] ?? q.starterCode ?? ''"
                :height="'240px'"
                :language="q.language"
                @update:model-value="(v: string) => (codeMap[q.id] = v)"
              />
              <a-button
                class="mt-2"
                type="primary"
                :loading="submittingQ === q.id"
                @click="doSubmit(q)"
              >
                提交判分
              </a-button>
              <div v-if="proResults[q.id]" class="mt-3">
                <a-descriptions :column="4" size="small" bordered>
                  <a-descriptions-item label="客观分">{{ proResults[q.id].objectiveScore ?? '-' }}</a-descriptions-item>
                  <a-descriptions-item label="AI质量分">{{ proResults[q.id].aiScore ?? '-' }}</a-descriptions-item>
                  <a-descriptions-item label="综合分">
                    <span class="font-bold text-blue-600">{{ proResults[q.id].finalScore ?? '-' }}</span>
                  </a-descriptions-item>
                  <a-descriptions-item label="教师分">{{ proResults[q.id].teacherScore ?? '-' }}</a-descriptions-item>
                </a-descriptions>
                <div v-if="proResults[q.id].compileLog" class="mt-2">
                  <pre class="max-h-28 overflow-auto rounded bg-gray-100 p-2 font-mono text-xs whitespace-pre-wrap text-red-500 dark:bg-gray-800">{{ proResults[q.id].compileLog }}</pre>
                </div>
                <div v-if="judgeCases(proResults[q.id]).length" class="mt-2">
                  <a-table
                    :data-source="judgeCases(proResults[q.id])"
                    row-key="name"
                    size="small"
                    :pagination="false"
                    :columns="[
                      { title: '用例', dataIndex: 'name' },
                      { title: '结果', dataIndex: 'passed', width: 90 },
                      { title: '输出摘录', dataIndex: 'stdoutExcerpt', ellipsis: true },
                    ]"
                  >
                    <template #bodyCell="{ column, record }">
                      <template v-if="column.dataIndex === 'passed'">
                        <a-tag :color="record.passed ? 'success' : 'error'">
                          {{ record.passed ? '通过' : record.timedOut ? '超时' : '未通过' }}
                        </a-tag>
                      </template>
                    </template>
                  </a-table>
                </div>
                <div v-if="proResults[q.id].aiComment" class="mt-2 rounded border p-2 text-xs">
                  <b>AI评语：</b>{{ proResults[q.id].aiComment }}
                </div>
              </div>
            </template>
          </template>
        </a-card>
        <a-empty v-if="!loading && !questions.length" description="该知识点暂无练习题" />
      </div>
    </a-spin>
  </Page>
</template>
