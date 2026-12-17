<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { TrainingAPI } from '#/api/edu/training';

import CodeEditor from '../components/CodeEditor.vue';
import { formatDateTime } from '../components/format';
import { parseJudgeCases } from '../components/judge';
import { LANGUAGE_COLOR, languageLabel } from '../components/languages';

const route = useRoute();

const trainingId = computed(() => String(route.query.trainingId || ''));
const training = ref<any>({});
const courseId = ref<string>(String(route.query.courseId || ''));
const stages = ref<any[]>([]);
const activeStageId = ref<string>('');
const docTab = ref('task');
const stageTab = ref('desc');
const loading = ref(false);

// 每个关卡独立的代码草稿
const codeMap = ref<Record<string, string>>({});

const activeStage = computed(
  () => stages.value.find((s) => s.id === activeStageId.value) as any,
);
const code = computed({
  get: () => codeMap.value[activeStageId.value] ?? activeStage.value?.starterCode ?? '',
  set: (v: string) => {
    codeMap.value[activeStageId.value] = v;
  },
});

onMounted(async () => {
  if (!trainingId.value) {
    message.warning('缺少实训参数，请从实训中心进入');
    return;
  }
  loading.value = true;
  try {
    const wb = await TrainingAPI.workbench(trainingId.value);
    training.value = wb.training || {};
    stages.value = wb.stages || [];
    if (!courseId.value) {
      const mine = (await TrainingAPI.myList()) || [];
      courseId.value = String(
        mine.find((t: any) => String(t.id) === trainingId.value)?.courseId || '',
      );
    }
    const target =
      stages.value.find((s) => s.id === route.query.stageId) ||
      stages.value.find((s) => !s.locked && !s.passed) ||
      stages.value.find((s) => !s.locked) ||
      stages.value[0];
    if (target) {
      activeStageId.value = target.id;
    }
  } finally {
    loading.value = false;
  }
});

function selectStage(s: any) {
  if (s.locked) {
    message.info('闯关制实训：通过前一关后自动解锁');
    return;
  }
  activeStageId.value = s.id;
  stageTab.value = 'desc';
}

// ===== 自定义运行 =====
const stdin = ref('');
const running = ref(false);
const runResult = ref<any>(null);

async function handleRun() {
  if (!activeStage.value) return;
  running.value = true;
  runResult.value = null;
  try {
    runResult.value = await TrainingAPI.run({
      stageId: activeStage.value.id,
      code: code.value,
      stdin: stdin.value,
    });
  } finally {
    running.value = false;
  }
}

// ===== 提交判分 =====
const submitting = ref(false);
const submitResult = ref<any>(null);

function judgeCases(sub: any) {
  return parseJudgeCases(sub?.judgeJson);
}

async function handleSubmit() {
  if (!activeStage.value) return;
  submitting.value = true;
  submitResult.value = null;
  try {
    const sub = await TrainingAPI.submit({
      courseId: courseId.value,
      stageId: activeStage.value.id,
      code: code.value,
    });
    submitResult.value = sub;
    // 刷新关卡状态（通过/解锁）
    const wb = await TrainingAPI.workbench(trainingId.value);
    stages.value = wb.stages || [];
    loadHistory();
    if (Number(sub.finalScore ?? 0) >= Number(activeStage.value.passScore ?? 60)) {
      message.success(`恭喜通过本关！综合分 ${sub.finalScore}`);
    } else {
      message.warning(`综合分 ${sub.finalScore ?? 0}，未达过关线 ${activeStage.value.passScore}，请继续改进`);
    }
  } finally {
    submitting.value = false;
  }
}

// ===== 提交历史 =====
const history = ref<any[]>([]);

async function loadHistory() {
  if (!activeStage.value) return;
  try {
    history.value = (await TrainingAPI.mySubmissions(activeStage.value.id)) || [];
  } catch {
    history.value = [];
  }
}

watch(activeStageId, () => {
  submitResult.value = null;
  runResult.value = null;
  loadHistory();
});
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <div class="flex gap-4" style="min-height: calc(100vh - 180px)">
        <!-- 左栏：文档 + 关卡列表 -->
        <div class="flex flex-col gap-3" style="flex: 0 0 340px">
          <a-card size="small">
            <template #title>{{ training.name }}</template>
            <a-tabs v-model:active-key="docTab" size="small">
              <a-tab-pane key="task" tab="实训任务书">
                <div
                  class="doc max-h-[240px] overflow-auto text-sm"
                  v-html="training.taskBook || training.intro || '暂无任务书'"
                />
              </a-tab-pane>
              <a-tab-pane key="guide" tab="实训指导书">
                <div
                  class="doc max-h-[240px] overflow-auto text-sm"
                  v-html="training.guideBook || '暂无指导书'"
                />
              </a-tab-pane>
            </a-tabs>
          </a-card>

          <a-card size="small" title="关卡列表">
            <div
              v-for="(s, idx) in stages"
              :key="s.id"
              class="mb-2 flex cursor-pointer items-center gap-2 rounded border px-3 py-2 transition"
              :class="[
                s.id === activeStageId ? 'border-blue-500 bg-blue-50' : '',
                s.locked ? 'opacity-60' : 'hover:border-blue-300',
              ]"
              @click="selectStage(s)"
            >
              <span v-if="s.locked">🔒</span>
              <span v-else-if="s.passed">✅</span>
              <span v-else>▶️</span>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium">{{ s.name }}</div>
                <div class="text-xs text-gray-400">
                  过关线 {{ s.passScore }} 分
                  <template v-if="s.bestScore !== null && s.bestScore !== undefined">
                    · 最好 {{ s.bestScore }} 分
                  </template>
                </div>
              </div>
              <a-tag v-if="idx === 0 && !s.locked" color="blue">起点</a-tag>
            </div>
          </a-card>
        </div>

        <!-- 右栏：关卡工作区 -->
        <div v-if="activeStage" class="flex min-w-0 flex-1 flex-col gap-3">
          <a-card size="small">
            <template #title>
              {{ activeStage.name }}
              <a-tag class="ml-2" :color="LANGUAGE_COLOR[activeStage.language] || 'blue'">
                {{ languageLabel(activeStage.language) }}
              </a-tag>
              <a-tag class="ml-2" color="green">过关线 {{ activeStage.passScore }}分</a-tag>
              <a-tag v-if="activeStage.passed" color="success">已通过</a-tag>
            </template>
            <a-tabs v-model:active-key="stageTab" size="small">
              <a-tab-pane key="desc" tab="任务描述">
                <div class="doc text-sm" v-html="activeStage.description || ''" />
              </a-tab-pane>
              <a-tab-pane key="guide" tab="分步引导">
                <div class="doc text-sm" v-html="activeStage.guidance || '暂无引导'" />
              </a-tab-pane>
            </a-tabs>
            <div v-if="(activeStage.caseNames || []).length" class="mt-2">
              <span class="text-xs text-gray-400">自动评判用例：</span>
              <a-tag v-for="c in activeStage.caseNames" :key="c" size="small" class="text-xs">
                {{ c }}
              </a-tag>
            </div>
          </a-card>

          <a-card size="small" :title="`编码区（${languageLabel(activeStage.language)}）`" class="flex-1">
            <CodeEditor
              v-model="code"
              height="320px"
              :language="activeStage.language"
              :placeholder="`在此编写${languageLabel(activeStage.language)}代码…`"
            />
            <div class="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <!-- 自定义运行 -->
              <div>
                <div class="mb-1 text-sm font-medium">自定义输入（stdin，可选）</div>
                <a-textarea v-model:value="stdin" :rows="3" placeholder="模拟程序标准输入，如：0" />
                <a-button class="mt-2" :loading="running" @click="handleRun">
                  ▶ 运行测试（不计分）
                </a-button>
                <div v-if="runResult" class="mt-2">
                  <div v-if="runResult.stdout !== null && runResult.stdout !== undefined" class="mb-2">
                    <div class="mb-1 text-xs text-gray-400">运行输出：</div>
                    <pre class="max-h-40 overflow-auto rounded bg-gray-100 p-2 font-mono text-xs whitespace-pre-wrap dark:bg-gray-800">{{ runResult.stdout || '(无输出)' }}</pre>
                  </div>
                  <div v-if="runResult.compileLog">
                    <div class="mb-1 text-xs text-gray-400">编译日志：</div>
                    <pre class="max-h-32 overflow-auto rounded bg-gray-100 p-2 font-mono text-xs whitespace-pre-wrap text-red-500 dark:bg-gray-800">{{ runResult.compileLog }}</pre>
                  </div>
                </div>
              </div>
              <!-- 提交判分 -->
              <div class="border-l pl-3" style="border-color: #f0f0f0">
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                  📤 提交判分
                </a-button>
                <div v-if="submitResult" class="mt-2">
                  <a-descriptions :column="3" size="small" bordered>
                    <a-descriptions-item label="客观分">
                      {{ submitResult.objectiveScore ?? '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="AI质量分">
                      {{ submitResult.aiScore ?? '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="综合分">
                      <span class="font-bold text-blue-600">{{ submitResult.finalScore ?? '-' }}</span>
                    </a-descriptions-item>
                  </a-descriptions>
                  <div v-if="submitResult.compileLog" class="mt-2">
                    <div class="mb-1 text-xs text-gray-400">编译日志：</div>
                    <pre class="max-h-28 overflow-auto rounded bg-gray-100 p-2 font-mono text-xs whitespace-pre-wrap text-red-500 dark:bg-gray-800">{{ submitResult.compileLog }}</pre>
                  </div>
                  <div v-if="judgeCases(submitResult).length" class="mt-2">
                    <div class="mb-1 text-xs text-gray-400">用例判定：</div>
                    <a-table
                      :data-source="judgeCases(submitResult)"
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
                  <div v-if="submitResult.aiComment" class="mt-2 rounded border p-2 text-xs">
                    <b>AI评语：</b>{{ submitResult.aiComment }}
                  </div>
                </div>
              </div>
            </div>
          </a-card>

          <a-card size="small" title="提交历史">
            <a-table
              :data-source="history"
              row-key="id"
              size="small"
              :pagination="{ pageSize: 5 }"
              :columns="[
                { title: '提交时间', key: 'submitTime', width: 170 },
                { title: '客观分', dataIndex: 'objectiveScore', width: 80, align: 'center' },
                { title: 'AI分', dataIndex: 'aiScore', width: 80, align: 'center' },
                { title: '综合分', key: 'final', width: 90, align: 'center' },
                { title: '教师分', dataIndex: 'teacherScore', width: 80, align: 'center' },
              ]"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'final'">
                  <span :class="Number(record.finalScore) >= activeStage.passScore ? 'font-semibold text-green-600' : 'font-semibold text-red-500'">
                    {{ record.finalScore ?? '-' }}
                  </span>
                </template>
                <template v-else-if="column.key === 'submitTime'">
                  {{ formatDateTime(record.submitTime) }}
                </template>
                <template v-else-if="column.dataIndex === 'objectiveScore' || column.dataIndex === 'aiScore' || column.dataIndex === 'teacherScore'">
                  {{ record[column.dataIndex] ?? '-' }}
                </template>
              </template>
            </a-table>
          </a-card>
        </div>
        <a-card v-else size="small">
          <a-empty description="请选择关卡" />
        </a-card>
      </div>
    </a-spin>
  </Page>
</template>

<style scoped>
.doc :deep(p) {
  margin-bottom: 0.5em;
}
</style>
