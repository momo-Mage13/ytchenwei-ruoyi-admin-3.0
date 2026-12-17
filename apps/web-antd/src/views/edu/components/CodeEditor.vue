<script setup lang="ts">
import type * as Monaco from 'monaco-editor';

import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { ensureMonaco, toMonacoLanguage } from './monaco';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    height?: string;
    language?: string;
    placeholder?: string;
    readOnly?: boolean;
  }>(),
  { height: '300px', language: 'c', placeholder: '', readOnly: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const hostRef = ref<HTMLDivElement>();
let editor: Monaco.editor.IStandaloneCodeEditor | null = null;
let themeObserver: MutationObserver | null = null;
const ready = ref(false);

function currentTheme(): string {
  return document.documentElement.classList.contains('dark')
    ? 'vs-dark'
    : 'vs';
}

onMounted(async () => {
  if (!hostRef.value) {
    return;
  }
  const monaco = await ensureMonaco();
  if (!hostRef.value) {
    return;
  }
  editor = monaco.editor.create(hostRef.value, {
    value: props.modelValue ?? '',
    language: toMonacoLanguage(props.language),
    theme: currentTheme(),
    readOnly: props.readOnly,
    fontSize: 14,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    automaticLayout: true,
    tabSize: 4,
    insertSpaces: true,
    renderWhitespace: 'selection',
    quickSuggestions: { other: true, comments: false, strings: false },
    suggestOnTriggerCharacters: true,
    wordBasedSuggestions: 'currentDocument',
    bracketPairColorization: { enabled: true },
    padding: { top: 8 },
    scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
  });
  ready.value = true;

  editor.onDidChangeModelContent(() => {
    emit('update:modelValue', editor?.getValue() ?? '');
  });

  // 跟随应用深浅色切换
  themeObserver = new MutationObserver(() => {
    monaco.editor.setTheme(currentTheme());
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
});

watch(
  () => props.modelValue,
  (v) => {
    if (editor && v !== editor.getValue()) {
      editor.setValue(v ?? '');
    }
  },
);

watch(
  () => props.language,
  (lang) => {
    const model = editor?.getModel();
    if (model) {
      ensureMonaco().then((monaco) => {
        monaco.editor.setModelLanguage(model, toMonacoLanguage(lang));
      });
    }
  },
);

onBeforeUnmount(() => {
  themeObserver?.disconnect();
  editor?.dispose();
  editor = null;
});
</script>

<template>
  <div class="code-editor" :style="{ height }">
    <div v-if="!ready" class="loading">编辑器加载中…</div>
    <div ref="hostRef" class="monaco-host" />
    <div
      v-if="ready && placeholder && !modelValue"
      class="placeholder"
      @click="editor?.focus()"
    >
      {{ placeholder }}
    </div>
  </div>
</template>

<style scoped>
.code-editor {
  position: relative;
  overflow: hidden;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #fff;
}

.monaco-host {
  position: absolute;
  inset: 0;
}

.loading {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
  background: #fafafa;
}

.placeholder {
  position: absolute;
  top: 8px;
  left: 12px;
  z-index: 2;
  color: #bfbfbf;
  font-family: 'Cascadia Code', Consolas, 'Courier New', monospace;
  font-size: 14px;
  pointer-events: none;
  user-select: none;
}

.dark .code-editor {
  border-color: #424242;
  background: #1f1f1f;
}

.dark .loading {
  background: #141414;
}
</style>
