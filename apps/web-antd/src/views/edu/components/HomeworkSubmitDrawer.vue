<script lang="ts" setup>
import { ref, watch } from 'vue';

import { message } from 'ant-design-vue';

import { HomeworkAPI } from '#/api/edu/homework';

import AttachmentList from './AttachmentList.vue';
import AttachmentUpload from './AttachmentUpload.vue';
import CodeEditor from './CodeEditor.vue';
import { formatDateTime } from './format';
import { parseJudgeCases } from './judge';
import { LANGUAGE_COLOR, languageLabel } from './languages';

/**
 * 作业提交抽屉（homework-mine 与课程学习详情共用）
 */
const props = defineProps<{
  open: boolean;
  homework: Record<string, any>;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submitted: [];
}>();

const code = ref('');
const submitting = ref(false);
const history = ref<any[]>([]);
const result = ref<any>(null);
const submitAttachmentIds = ref('');

function judgeCases(sub: any) {
  return parseJudgeCases(sub?.judgeJson);
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen && props.homework?.id) {
      code.value =
        props.homework.starterCode ||
        '#include <stdio.h>\nint main()\n{\n    \n    return 0;\n}\n';
      result.value = null;
      submitAttachmentIds.value = '';
      history.value =
        (await HomeworkAPI.mySubmissions(String(props.homework.id))) || [];
    }
  },
);

async function handleSubmit() {
  if (!code.value.trim()) {
    message.warning('请编写代码后再提交');
    return;
  }
  submitting.value = true;
  result.value = null;
  try {
    result.value = await HomeworkAPI.submit({
      courseId: String(props.homework.courseId),
      homeworkId: String(props.homework.id),
      code: code.value,
      attachmentIds: submitAttachmentIds.value,
    });
    history.value =
      (await HomeworkAPI.mySubmissions(String(props.homework.id))) || [];
    message.success(`提交成功，综合分 ${result.value.finalScore ?? '-'}`);
    emit('submitted');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <a-drawer
    :open="open"
    :title="homework.title"
    width="860px"
    @update:open="(v: boolean) => emit('update:open', v)"
  >
    <div class="space-y-4">
      <div class="rounded border p-3 text-sm">
        <div class="mb-1 flex flex-wrap items-center gap-2">
          <span class="font-medium">作业要求</span>
          <a-tag v-if="homework.courseName" color="blue">
            {{ homework.courseName }}
          </a-tag>
          <span v-if="homework.teacherName" class="text-xs text-gray-500">
            教师：{{ homework.teacherName }}
          </span>
          <span class="text-xs text-gray-500">
            布置于 {{ formatDateTime(homework.startTime || homework.createTime) }}
          </span>
          <span class="text-xs text-gray-500">
            截止 {{ formatDateTime(homework.deadline) }}
          </span>
        </div>
        <div v-html="homework.description || ''" />
        <div v-if="homework.attachmentIds" class="mt-2 border-t pt-2">
          <div class="mb-1 text-xs text-gray-500">
            教师上传的要求附件（点击下载查看）：
          </div>
          <AttachmentList :ids="homework.attachmentIds" />
        </div>
      </div>

      <div>
        <div class="mb-1 font-medium">
          我的代码（{{ languageLabel(homework.language) }}）
          <a-tag :color="LANGUAGE_COLOR[homework.language] || 'blue'" class="ml-1">
            {{ languageLabel(homework.language) }}
          </a-tag>
        </div>
        <CodeEditor v-model="code" height="300px" :language="homework.language" />
        <div class="mt-2">
          <div class="mb-1 text-sm text-gray-500">
            提交附件（可选：项目源码包、设计文档、运行截图等）
          </div>
          <AttachmentUpload
            v-model="submitAttachmentIds"
            hint="随本次提交一并提供，教师批阅时可下载，单文件≤50MB"
          />
        </div>
        <a-button
          class="mt-3"
          type="primary"
          :loading="submitting"
          @click="handleSubmit"
        >
          提交作业（自动判分）
        </a-button>
      </div>

      <div v-if="result">
        <div class="mb-1 font-medium">本次判分结果</div>
        <a-descriptions :column="4" size="small" bordered>
          <a-descriptions-item label="客观分">
            {{ result.objectiveScore ?? '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="AI质量分">
            {{ result.aiScore ?? '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="综合分">
            <span class="font-bold text-blue-600">
              {{ result.finalScore ?? '-' }}
            </span>
          </a-descriptions-item>
          <a-descriptions-item label="状态">
            {{ result.status === 2 ? '已复核' : '已自动判分' }}
          </a-descriptions-item>
        </a-descriptions>
        <div v-if="result.compileLog" class="mt-2">
          <pre class="max-h-32 overflow-auto rounded bg-gray-100 p-2 font-mono text-xs whitespace-pre-wrap text-red-500 dark:bg-gray-800">{{ result.compileLog }}</pre>
        </div>
        <div v-if="result.aiComment" class="mt-2 rounded border p-2 text-xs">
          <b>AI评语：</b>{{ result.aiComment }}
        </div>
        <div v-if="result.attachmentIds" class="mt-2">
          <div class="mb-1 text-xs text-gray-500">本次提交附件：</div>
          <AttachmentList :ids="result.attachmentIds" />
        </div>
      </div>

      <div>
        <div class="mb-1 font-medium">提交历史</div>
        <a-table
          :data-source="history"
          row-key="id"
          size="small"
          :pagination="{ pageSize: 5 }"
          :columns="[
            { title: '时间', key: 'submitTime', width: 170 },
            { title: '客观分', dataIndex: 'objectiveScore', width: 80, align: 'center' },
            { title: 'AI分', dataIndex: 'aiScore', width: 80, align: 'center' },
            { title: '综合分', key: 'final', width: 90, align: 'center' },
            { title: '教师分', dataIndex: 'teacherScore', width: 80, align: 'center' },
            { title: '附件', key: 'atts', width: 60, align: 'center' },
            { title: '用例', key: 'cases', width: 80, align: 'center' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'submitTime'">
              {{ formatDateTime(record.submitTime) }}
            </template>
            <template v-else-if="column.key === 'final'">
              <span class="font-semibold">{{ record.finalScore ?? '-' }}</span>
            </template>
            <template v-else-if="column.key === 'atts'">
              <AttachmentList
                v-if="record.attachmentIds"
                :ids="record.attachmentIds"
              />
              <span v-else class="text-gray-400">-</span>
            </template>
            <template v-else-if="column.key === 'cases'">
              <a-tag
                v-for="c in judgeCases(record).slice(0, 3)"
                :key="c.name"
                :color="c.passed ? 'success' : 'error'"
              >
                {{ c.passed ? '过' : '败' }}
              </a-tag>
            </template>
          </template>
        </a-table>
      </div>
    </div>
  </a-drawer>
</template>
