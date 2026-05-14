<script setup lang="ts">
import { ref, nextTick } from 'vue';

import { Page } from '@vben/common-ui';
import { message } from 'ant-design-vue';

defineOptions({
  name: 'TeachingAIAssistant',
});

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestions?: string[];
}

const messages = ref<ChatMessage[]>([
  {
    role: 'assistant',
    content: '你好!我是 AI 助教,有什么可以帮助你的吗?我可以回答课程相关问题、提供学习建议等。',
    timestamp: new Date(),
  },
]);

const inputMessage = ref('');
const loading = ref(false);
const chatContainerRef = ref<HTMLElement>();

// 模拟 AI 回复
function simulateAIResponse(userMessage: string) {
  const responses = [
    {
      reply: '这是一个很好的问题!根据课程内容,这个概念主要涉及以下几个方面:\n\n1. 基础理论知识\n2. 实际应用场景\n3. 相关案例分析\n\n建议您先复习一下教材第3章的内容,然后我们可以通过具体例子来深入理解。',
      suggestions: ['能举个具体例子吗?', '这个知识点重要吗?', '有没有相关练习题?'],
    },
    {
      reply: '根据我的分析,我给您以下学习建议:\n\n📚 学习方法:\n- 制定合理的学习计划\n- 多做练习题巩固知识\n- 与同学讨论交流\n\n⏰ 时间管理:\n- 每天保持2-3小时学习时间\n- 采用番茄工作法提高效率\n- 定期复习已学内容',
      suggestions: ['帮我制定详细计划', '推荐一些学习资源', '如何检验学习效果?'],
    },
    {
      reply: '今天的课程重点总结如下:\n\n✅ 核心知识点:\n1. 概念定义与原理\n2. 关键公式推导\n3. 应用方法技巧\n\n📝 需要掌握:\n- 基本理论框架\n- 解题思路方法\n- 实际应用案例\n\n💡 课后作业:\n请完成教材第5章的练习题1-5题',
      suggestions: ['解释第一个知识点', '有视频教程吗?', '作业什么时候交?'],
    },
  ];

  // 根据用户消息关键词选择回复
  if (userMessage.includes('总结') || userMessage.includes('重点')) {
    return responses[2];
  } else if (userMessage.includes('建议') || userMessage.includes('计划')) {
    return responses[1];
  } else {
    return responses[0];
  }
}

async function handleSend() {
  if (!inputMessage.value.trim()) {
    message.warning('请输入消息内容');
    return;
  }

  const userMessage: ChatMessage = {
    role: 'user',
    content: inputMessage.value,
    timestamp: new Date(),
  };

  messages.value.push(userMessage);
  const currentMessage = inputMessage.value;
  inputMessage.value = '';
  loading.value = true;

  // 模拟网络延迟
  setTimeout(async () => {
    try {
      const response = simulateAIResponse(currentMessage);

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.reply,
        timestamp: new Date(),
        suggestions: response.suggestions,
      };

      messages.value.push(assistantMessage);
      await scrollToBottom();
    } catch (error) {
      message.error('发送消息失败,请稍后重试');
      console.error(error);
    } finally {
      loading.value = false;
    }
  }, 1000 + Math.random() * 1000);
}

async function handleSuggestionClick(suggestion: string) {
  inputMessage.value = suggestion;
  await handleSend();
}

async function scrollToBottom() {
  await nextTick();
  if (chatContainerRef.value) {
    chatContainerRef.value.scrollTop = chatContainerRef.value.scrollHeight;
  }
}

function formatTime(date: Date) {
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}
</script>

<template>
  <Page :auto-content-height="true" title="AI 助教">
    <div class="flex h-full gap-4">
      <!-- 聊天区域 -->
      <div class="flex-1 flex flex-col bg-white rounded-lg shadow">
        <!-- 消息列表 -->
        <div ref="chatContainerRef" class="flex-1 overflow-y-auto p-4 space-y-4">
          <div
            v-for="(msg, index) in messages"
            :key="index"
            class="flex"
            :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[70%] rounded-lg p-4"
              :class="
                msg.role === 'user'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-800'
              "
            >
              <div class="text-sm mb-1 opacity-75">
                {{ msg.role === 'user' ? '你' : 'AI 助教' }} · {{ formatTime(msg.timestamp) }}
              </div>
              <div class="text-base leading-relaxed whitespace-pre-wrap">
                {{ msg.content }}
              </div>
              
              <!-- 建议问题 -->
              <div
                v-if="msg.suggestions && msg.suggestions.length > 0"
                class="mt-3 space-y-2"
              >
                <div
                  v-for="(suggestion, idx) in msg.suggestions"
                  :key="idx"
                  class="text-sm cursor-pointer hover:underline opacity-80"
                  @click="handleSuggestionClick(suggestion)"
                >
                  💡 {{ suggestion }}
                </div>
              </div>
            </div>
          </div>

          <!-- 加载状态 -->
          <div v-if="loading" class="flex justify-start">
            <div class="bg-gray-100 rounded-lg p-4">
              <div class="flex space-x-2">
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s" />
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.4s" />
              </div>
            </div>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="border-t p-4">
          <div class="flex gap-2">
            <a-input
              v-model:value="inputMessage"
              placeholder="输入您的问题..."
              :disabled="loading"
              @press-enter="handleSend"
            >
              <template #suffix>
                <a-button
                  type="primary"
                  :loading="loading"
                  :disabled="!inputMessage.trim()"
                  @click="handleSend"
                >
                  发送
                </a-button>
              </template>
            </a-input>
          </div>
          <div class="mt-2 text-xs text-gray-500">
            AI 助教可以回答课程问题、提供学习建议、解答疑惑等
          </div>
        </div>
      </div>

      <!-- 右侧快捷功能 -->
      <div class="w-64 space-y-4">
        <a-card title="快捷功能" size="small">
          <div class="space-y-2">
            <a-button block @click="inputMessage = '帮我总结一下今天的课程重点'">
              📚 总结课程重点
            </a-button>
            <a-button block @click="inputMessage = '给我一些学习建议'">
              💡 获取学习建议
            </a-button>
            <a-button block @click="inputMessage = '帮我制定学习计划'">
              📅 制定学习计划
            </a-button>
            <a-button block @click="inputMessage = '解释一下这个概念'">
              ❓ 解释概念
            </a-button>
          </div>
        </a-card>

        <a-card title="常见问题" size="small">
          <div class="space-y-2 text-sm">
            <div class="cursor-pointer hover:text-blue-500" @click="inputMessage = '这门课怎么备考?'">
              🔸 这门课怎么备考?
            </div>
            <div class="cursor-pointer hover:text-blue-500" @click="inputMessage = '有哪些参考资料?'">
              🔸 有哪些参考资料?
            </div>
            <div class="cursor-pointer hover:text-blue-500" @click="inputMessage = '作业要求是什么?'">
              🔸 作业要求是什么?
            </div>
            <div class="cursor-pointer hover:text-blue-500" @click="inputMessage = '考试时间安排?'">
              🔸 考试时间安排?
            </div>
          </div>
        </a-card>

        <a-card title="AI 功能说明" size="small">
          <div class="text-xs text-gray-600 space-y-1">
            <p>✨ 智能问答 - 回答课程相关问题</p>
            <p>📖 学习指导 - 提供个性化学习建议</p>
            <p>📝 作业辅导 - 帮助理解作业要求</p>
            <p>🎯 考试准备 - 提供复习重点和策略</p>
          </div>
        </a-card>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.animate-bounce {
  animation: bounce 1s infinite;
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}
</style>
