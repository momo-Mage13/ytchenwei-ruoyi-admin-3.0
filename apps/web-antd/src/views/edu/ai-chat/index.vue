<script lang="ts" setup>
import { nextTick, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { EduAiAPI } from '#/api/edu/ai';
import { PlanAPI } from '#/api/edu/plan';

interface Msg {
  content: string;
  role: 'assistant' | 'user';
}

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const msgs = ref<Msg[]>([
  {
    content: '你好，我是课程助教。我不会直接把答案给你，而是用几个问题陪你把思路理清楚。说说你卡在哪？',
    role: 'assistant',
  },
]);
const input = ref('');
const sending = ref(false);
const listEl = ref<HTMLElement>();

onMounted(async () => {
  const plans = await PlanAPI.myPlans().catch(() => []);
  const map = new Map<string, any>();
  (plans || []).forEach((p: any) => {
    if (p.courseId && !map.has(String(p.courseId))) {
      map.set(String(p.courseId), { courseName: p.courseName || p.title, id: p.courseId });
    }
  });
  courses.value = [...map.values()];
  courseId.value = courses.value[0] ? String(courses.value[0]!.id) : undefined;
});

async function send() {
  const text = input.value.trim();
  if (!text || sending.value) return;
  msgs.value.push({ content: text, role: 'user' });
  input.value = '';
  sending.value = true;
  await scrollBottom();
  try {
    const res = await EduAiAPI.socratic(
      text,
      msgs.value.slice(0, -1).map((m) => ({ content: m.content, role: m.role })),
      courseId.value,
    );
    msgs.value.push({ content: res.answer, role: 'assistant' });
  } finally {
    sending.value = false;
    await scrollBottom();
  }
}

function clearChat() {
  msgs.value = msgs.value.slice(0, 1);
}

async function scrollBottom() {
  await nextTick();
  if (listEl.value) {
    listEl.value.scrollTop = listEl.value.scrollHeight;
  }
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="flex h-full flex-col">
      <div class="mb-3 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="font-medium">课程：</span>
          <a-select
            v-model:value="courseId"
            style="width: 220px"
            :options="courses.map((c) => ({ label: c.courseName, value: String(c.id) }))"
          />
        </div>
        <a-button size="small" @click="clearChat">清空对话</a-button>
      </div>

      <a-alert
        class="mb-3"
        type="info"
        show-icon
        message="启发式研讨：助教只给追问与方向，不给完整答案。适合用来理清概念、拆解题目。"
      />

      <div ref="listEl" class="flex-1 overflow-y-auto rounded border border-gray-100 bg-gray-50 p-4">
        <div class="flex flex-col gap-3">
          <div
            v-for="(m, idx) in msgs"
            :key="idx"
            class="flex"
            :class="m.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[78%] whitespace-pre-wrap rounded-lg px-4 py-2 text-sm"
              :class="m.role === 'user' ? 'bg-blue-500 text-white' : 'bg-white shadow-sm'"
            >
              {{ m.content }}
            </div>
          </div>
          <div v-if="sending" class="text-xs text-gray-400">助教正在思考…</div>
        </div>
      </div>

      <div class="mt-3 flex gap-2">
        <a-textarea
          v-model:value="input"
          :rows="2"
          placeholder="描述你的疑问，例如：为什么循环里用 break 后结果不对？"
          @press-enter="send"
        />
        <a-button type="primary" :loading="sending" @click="send">发送</a-button>
      </div>
    </div>
  </Page>
</template>
