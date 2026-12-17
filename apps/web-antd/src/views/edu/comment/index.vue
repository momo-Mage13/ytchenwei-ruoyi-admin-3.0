<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { Select, message } from 'ant-design-vue';

import { requestClient } from '#/api/request';
import { GradebookAPI } from '#/api/edu/gradebook';
import { TeachingAPI } from '#/api/teaching';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const students = ref<any[]>([]);
const userId = ref<string | undefined>();
const comment = ref('');
const aiGenerated = ref(false);
const generating = ref(false);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await loadStudents();
  }
});

async function loadStudents() {
  if (!courseId.value) return;
  const gb = await GradebookAPI.view(courseId.value);
  students.value = gb.rows || [];
  userId.value = students.value[0] ? String(students.value[0]!.userId) : undefined;
}

async function generate() {
  if (!userId.value) {
    message.warning('请先选择学生');
    return;
  }
  generating.value = true;
  try {
    const res: any = await requestClient.post('/education/comment/generate', {
      userId: userId.value,
    });
    comment.value = res?.comment || '';
    aiGenerated.value = Boolean(res?.aiGenerated);
  } finally {
    generating.value = false;
  }
}

async function copy() {
  if (!comment.value) return;
  await navigator.clipboard.writeText(comment.value);
  message.success('已复制到剪贴板');
}

watch(courseId, () => loadStudents());
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        style="width: 220px"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
      />
      <span class="font-medium">学生：</span>
      <Select
        v-model:value="userId"
        style="width: 180px"
        :options="students.map((s) => ({ label: s.name || s.studentName, value: String(s.userId) }))"
      />
      <a-button type="primary" :loading="generating" @click="generate">生成评语</a-button>
    </div>

    <a-card size="small">
      <template #title>
        评语草稿
        <a-tag v-if="aiGenerated" color="blue" class="ml-2">AI 生成</a-tag>
        <a-tag v-else-if="comment" class="ml-2">模板生成</a-tag>
      </template>
      <a-textarea v-model:value="comment" :rows="6" placeholder="点击「生成评语」后可在此修改" />
      <div class="mt-3 flex gap-2">
        <a-button :disabled="!comment" @click="copy">复制评语</a-button>
      </div>
      <div class="mt-2 text-xs text-gray-400">
        评语基于该生学业档案（课程表现、复盘记录、待办情况）生成，可自行修改后使用。
      </div>
    </a-card>
  </Page>
</template>
