<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { DiagnosisAPI } from '#/api/edu/diagnosis';

import CodeEditor from '../components/CodeEditor.vue';
import { formatDateTime } from '../components/format';
import { LANGUAGE_OPTIONS } from '../components/languages';

const language = ref<string>('c');

const STARTERS: Record<string, string> = {
  c: '#include <stdio.h>\nint main()\n{\n    // 把你的C代码粘贴到这里，AI帮你逐行找问题\n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\nint main()\n{\n    // 把你的C++代码粘贴到这里\n    return 0;\n}\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        // 把你的Java代码粘贴到这里（类名须为Main）\n    }\n}\n',
  python: '# 把你的Python代码粘贴到这里\n',
};

const code = ref(STARTERS.c as string);

function onLanguageChange(v: string) {
  if (!code.value.trim() || Object.values(STARTERS).includes(code.value)) {
    code.value = STARTERS[v] ?? STARTERS.c!;
  }
}
const submitting = ref(false);
const result = ref<any>(null);

const history = ref<any[]>([]);
const total = ref(0);
const pageNum = ref(1);
const pageSize = ref(10);

onMounted(() => loadHistory());

async function loadHistory() {
  const page = await DiagnosisAPI.myList({
    pageNum: pageNum.value,
    pageSize: pageSize.value,
  });
  history.value = page.rows || [];
  total.value = page.total || 0;
}

async function handleSubmit() {
  if (!code.value.trim()) {
    message.warning('请粘贴要诊断的代码');
    return;
  }
  submitting.value = true;
  result.value = null;
  try {
    const r = await DiagnosisAPI.submit({
      code: code.value,
      language: language.value,
    });
    if (r && r.judgeJson) {
      result.value = { ...r, parsed: parseDiag(r.judgeJson) };
      message.success('诊断完成');
    } else {
      message.warning('AI暂未返回诊断结果，请稍后重试');
    }
    await loadHistory();
  } finally {
    submitting.value = false;
  }
}

function parseDiag(judgeJson: string) {
  try {
    const obj = judgeJson ? JSON.parse(judgeJson) : null;
    return obj && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

const errorTypeMap: Record<string, string> = {
  syntax: '语法错误',
  logic: '逻辑错误',
  runtime: '运行时风险',
  style: '规范问题',
  none: '无明显问题',
};

async function viewHistory(row: any) {
  const detail = await DiagnosisAPI.myDetail(row.id);
  result.value = { ...detail, parsed: parseDiag(detail.judgeJson || '') };
}

async function onPage(p: number) {
  pageNum.value = p;
  await loadHistory();
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <!-- 左：提交诊断 -->
      <div class="space-y-4">
        <a-card size="small" title="提交代码，AI逐行诊断">
          <div class="mb-2 flex items-center gap-2">
            <span class="text-sm">编程语言：</span>
            <a-select
              v-model:value="language"
              :options="[...LANGUAGE_OPTIONS]"
              style="width: 140px"
              @change="onLanguageChange"
            />
          </div>
          <CodeEditor v-model="code" height="360px" :language="language" />
          <a-button
            class="mt-3"
            type="primary"
            :loading="submitting"
            @click="handleSubmit"
          >
            🩺 开始诊断
          </a-button>
        </a-card>

        <a-card size="small" title="诊断历史">
          <a-table
            :data-source="history"
            row-key="id"
            size="small"
            :pagination="{
              current: pageNum,
              pageSize: pageSize,
              total: total,
              onChange: onPage,
            }"
            :columns="[
              { title: '时间', key: 'submitTime', width: 170 },
              { title: '代码摘录', key: 'excerpt', ellipsis: true },
              { title: '操作', key: 'action', width: 70 },
            ]"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'submitTime'">
                {{ formatDateTime(record.submitTime) }}
              </template>
              <template v-else-if="column.key === 'excerpt'">
                <span class="font-mono text-xs">{{ (record.code || '').slice(0, 60) }}</span>
              </template>
              <template v-else-if="column.key === 'action'">
                <a @click="viewHistory(record)">查看</a>
              </template>
            </template>
          </a-table>
        </a-card>
      </div>

      <!-- 右：诊断结果 -->
      <a-card size="small" title="诊断结果" class="self-start">
        <template v-if="result?.parsed">
          <div class="mb-3 flex flex-wrap items-center gap-3">
            <a-tag color="red" class="text-sm">
              {{ errorTypeMap[result.parsed.errorType] || result.parsed.errorType }}
            </a-tag>
            <a-tag v-if="result.parsed.score !== undefined" color="blue">
              代码质量分：{{ result.parsed.score }}
            </a-tag>
          </div>

          <div v-if="(result.parsed.lineHints || []).length" class="mb-4">
            <div class="mb-1 font-medium">逐行提示</div>
            <div
              v-for="(h, i) in result.parsed.lineHints"
              :key="i"
              class="mb-1 rounded border-l-4 border-orange-400 bg-orange-50 px-3 py-2 text-sm dark:bg-opacity-10"
            >
              <a-tag color="orange" size="small">第{{ h.line }}行</a-tag>
              {{ h.issue }}
            </div>
          </div>

          <div v-if="(result.parsed.problems || []).length" class="mb-4">
            <div class="mb-1 font-medium">问题清单</div>
            <ol class="list-decimal space-y-1 pl-6 text-sm">
              <li v-for="(p, i) in result.parsed.problems" :key="i">{{ p }}</li>
            </ol>
          </div>

          <div v-if="(result.parsed.suggestions || []).length" class="mb-4">
            <div class="mb-1 font-medium">修改建议</div>
            <ul class="list-disc space-y-1 pl-6 text-sm text-green-700">
              <li v-for="(s, i) in result.parsed.suggestions" :key="i">{{ s }}</li>
            </ul>
          </div>

          <div v-if="(result.parsed.knowledgePoints || []).length">
            <div class="mb-1 font-medium">涉及知识点</div>
            <a-tag v-for="(k, i) in result.parsed.knowledgePoints" :key="i" color="blue">
              {{ k }}
            </a-tag>
          </div>
        </template>
        <a-empty v-else description="提交代码后在此查看诊断结果" />
      </a-card>
    </div>
  </Page>
</template>
