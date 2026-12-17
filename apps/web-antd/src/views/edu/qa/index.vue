<script setup lang="ts">
import type { TeachingQaMessage, TeachingQaSession } from '#/api/teaching/qa';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { useRoute } from 'vue-router';

import {
  Button,
  Empty,
  Input,
  InputNumber,
  message,
  Select,
  Space,
  Tag,
  TypographyText,
} from 'ant-design-vue';

import { teachingKnowledgeList } from '#/api/teaching/knowledge-base';
import {
  teachingQaAskStream,
  teachingQaSessionList,
  teachingQaSessionMessages,
} from '#/api/teaching/qa';

const route = useRoute();

const question = ref('');
const knowledgeId = ref<string>();
const topK = ref(5);
const streaming = ref(false);
const stopping = ref(false);
const knowledgeOptions = ref<any[]>([]);

const sessions = ref<TeachingQaSession[]>([]);
const activeSessionId = ref<number>();
const messages = ref<TeachingQaMessage[]>([]);
const messageListRef = ref<HTMLElement>();
const streamAbortController = ref<AbortController>();
const stoppedByUser = ref(false);

const sending = computed(() => streaming.value);

const sortedSessions = computed(() => {
  return [...sessions.value].sort((a, b) => {
    const ta = a.updateTime ? new Date(a.updateTime).getTime() : 0;
    const tb = b.updateTime ? new Date(b.updateTime).getTime() : 0;
    if (tb !== ta) {
      return tb - ta;
    }
    return (b.id || 0) - (a.id || 0);
  });
});

onMounted(async () => {
  await loadKnowledgeOptions();
  await loadSessions();
});

watch(knowledgeId, async () => {
  await loadSessions();
  messages.value = [];
  activeSessionId.value = undefined;
});

watch(
  () => messages.value.length,
  async () => {
    await scrollToBottom();
  },
);

async function loadKnowledgeOptions() {
  const res = await teachingKnowledgeList();
  knowledgeOptions.value = (res.rows || []).map((item: any) => ({
    label: item.kname,
    value: String(item.id),
  }));
  // 课程学习页跳转注入：学生无权列出教师知识库，需合成选项并预选
  const queryKid = route.query.knowledgeId as string;
  if (queryKid) {
    if (!knowledgeOptions.value.some((o) => o.value === String(queryKid))) {
      knowledgeOptions.value.unshift({
        label: (route.query.kbName as string) || '课程知识库',
        value: String(queryKid),
      });
    }
    knowledgeId.value = String(queryKid);
  }
}

async function loadSessions() {
  const list = await teachingQaSessionList({ knowledgeId: knowledgeId.value });
  sessions.value = list || [];
}

async function openSession(session: TeachingQaSession) {
  activeSessionId.value = session.id;
  const list = await teachingQaSessionMessages(session.id);
  messages.value = list || [];
  await scrollToBottom();
}

function newSession() {
  activeSessionId.value = undefined;
  messages.value = [];
}

async function scrollToBottom() {
  await nextTick();
  const el = messageListRef.value;
  if (el) {
    el.scrollTop = el.scrollHeight;
  }
}

function appendUserMessage(content: string) {
  messages.value.push({
    id: Date.now(),
    sessionId: activeSessionId.value || 0,
    role: 'user',
    content,
    references: [],
  });
}

function ensureAssistantMessage() {
  const last = messages.value[messages.value.length - 1];
  if (!last || last.role !== 'assistant') {
    messages.value.push({
      id: Date.now() + 1,
      sessionId: activeSessionId.value || 0,
      role: 'assistant',
      content: '',
      references: [],
    });
  }
}

function appendAssistantChunk(chunk: string) {
  ensureAssistantMessage();
  const last = messages.value[messages.value.length - 1];
  if (last) {
    last.content += chunk;
  }
}

function markStoppedForLastAssistant() {
  const last = messages.value[messages.value.length - 1];
  if (!last || last.role !== 'assistant') {
    return;
  }
  if (!last.content.includes('已停止生成')) {
    last.content = `${last.content}\n\n已停止生成`;
  }
}

async function handleAskStream() {
  if (!knowledgeId.value) {
    message.warning('请选择知识库');
    return;
  }
  if (!question.value.trim()) {
    message.warning('请输入问题');
    return;
  }

  const q = question.value;
  appendUserMessage(q);
  question.value = '';
  streaming.value = true;
  stopping.value = false;
  stoppedByUser.value = false;
  streamAbortController.value = new AbortController();

  try {
    await teachingQaAskStream(
      {
        knowledgeId: knowledgeId.value,
        question: q,
        topK: topK.value,
        sessionId: activeSessionId.value,
      },
      {
        onMessage: (chunk) => {
          appendAssistantChunk(chunk);
          void scrollToBottom();
        },
        onDone: async (payload) => {
          if (payload.sessionId) {
            activeSessionId.value = payload.sessionId;
          }
          const last = messages.value[messages.value.length - 1];
          if (last && last.role === 'assistant') {
            last.content = payload.answer || last.content;
            last.references = payload.references || [];
          }
          await loadSessions();
        },
        onError: (error) => {
          if (streamAbortController.value?.signal.aborted || stopping.value) {
            return;
          }
          message.error(error || '流式提问失败');
        },
      },
      streamAbortController.value.signal,
    );
  } catch (error: any) {
    if (
      streamAbortController.value?.signal.aborted ||
      stopping.value ||
      error?.name === 'AbortError'
    ) {
      return;
    }
    message.error('流式提问失败，请稍后再试');
  } finally {
    if (stoppedByUser.value) {
      markStoppedForLastAssistant();
    }
    streaming.value = false;
    stopping.value = false;
    stoppedByUser.value = false;
    streamAbortController.value = undefined;
  }
}

function stopStream() {
  if (!streaming.value || !streamAbortController.value) {
    return;
  }
  stopping.value = true;
  stoppedByUser.value = true;
  streamAbortController.value.abort();
}

function handleInputEnter(e: KeyboardEvent) {
  if (e.shiftKey) {
    return;
  }
  e.preventDefault();
  if (!sending.value) {
    void handleAskStream();
  }
}

function formatTime(raw?: string) {
  if (!raw) {
    return '';
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}
</script>

<template>
  <div class="qa-chat-page">
    <aside class="session-panel">
      <div class="session-header">
        <Button type="primary" block @click="newSession">+ 新会话</Button>
      </div>
      <div class="session-list">
        <Button
          v-for="item in sortedSessions"
          :key="item.id"
          block
          class="session-item"
          :type="activeSessionId === item.id ? 'primary' : 'default'"
          @click="openSession(item)"
        >
          <div class="session-title">{{ item.title || '未命名会话' }}</div>
        </Button>
      </div>
    </aside>

    <main class="chat-panel">
      <header class="chat-toolbar">
        <Space>
          <Select
            v-model:value="knowledgeId"
            :options="knowledgeOptions"
            placeholder="请选择知识库"
            style="width: 220px"
          />
          <InputNumber
            v-model:value="topK"
            :min="1"
            :max="20"
            style="width: 120px"
          />
          <Tag :color="streaming ? 'processing' : 'default'">
            {{ streaming ? '生成中' : '就绪' }}
          </Tag>
        </Space>
      </header>

      <section ref="messageListRef" class="message-list">
        <Empty v-if="messages.length === 0" description="开始提问吧" />
        <div
          v-for="item in messages"
          :key="item.id"
          class="message-row"
          :class="item.role === 'user' ? 'user' : 'assistant'"
        >
          <div class="avatar">{{ item.role === 'user' ? '你' : 'AI' }}</div>
          <div class="bubble-wrap">
            <div class="bubble">{{ item.content }}</div>
            <div class="meta">
              <TypographyText type="secondary">
                {{ formatTime(item.createTime as any) }}
              </TypographyText>
            </div>
            <div
              v-if="
                item.role === 'assistant' &&
                item.references &&
                item.references.length > 0
              "
              class="refs"
            >
              <div class="refs-title">参考片段</div>
              <div
                v-for="(refItem, idx) in item.references"
                :key="`${item.id}-${idx}`"
                class="ref-item"
              >
                {{ refItem }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer class="input-panel">
        <Input.TextArea
          v-model:value="question"
          :rows="3"
          :auto-size="{ minRows: 3, maxRows: 8 }"
          :disabled="sending"
          placeholder="输入问题，Enter 发送，Shift + Enter 换行"
          @keydown.enter="handleInputEnter"
        />
        <div class="input-actions">
          <Button
            :type="streaming ? 'default' : 'primary'"
            :danger="streaming"
            @click="streaming ? stopStream() : handleAskStream()"
          >
            {{ streaming ? '停止生成' : '发送' }}
          </Button>
        </div>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.qa-chat-page {
  display: flex;
  gap: 12px;
  height: calc(100vh - 150px);
}

.session-panel {
  width: 280px;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fff;
  display: flex;
  flex-direction: column;
}

.session-header {
  padding: 12px;
  border-bottom: 1px solid #f5f5f5;
}

.session-list {
  padding: 12px;
  overflow: auto;
}

.session-item {
  margin-bottom: 8px;
  text-align: left;
}

.session-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-panel {
  flex: 1;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fff;
  display: flex;
  flex-direction: column;
}

.chat-toolbar {
  padding: 12px 16px;
  border-bottom: 1px solid #f5f5f5;
}

.message-list {
  flex: 1;
  overflow: auto;
  padding: 16px;
  background: #fafafa;
}

.message-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
}

.message-row.user {
  flex-direction: row-reverse;
}

.avatar {
  width: 32px;
  height: 32px;
  line-height: 32px;
  text-align: center;
  border-radius: 50%;
  background: #e6f4ff;
  color: #1677ff;
  font-size: 12px;
  flex: 0 0 auto;
}

.bubble-wrap {
  max-width: 78%;
}

.bubble {
  padding: 10px 12px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #f0f0f0;
  white-space: pre-wrap;
  line-height: 1.7;
}

.message-row.user .bubble {
  background: #1677ff;
  color: #fff;
  border: none;
}

.meta {
  margin-top: 4px;
}

.refs {
  margin-top: 8px;
  padding: 8px;
  border-radius: 8px;
  border: 1px dashed #d9d9d9;
  background: #fff;
}

.refs-title {
  font-size: 12px;
  color: #888;
  margin-bottom: 6px;
}

.ref-item {
  margin-top: 4px;
  font-size: 12px;
  color: #666;
  white-space: pre-wrap;
}

.input-panel {
  padding: 12px 16px;
  border-top: 1px solid #f5f5f5;
}

.input-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
