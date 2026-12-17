<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { AttachmentAPI } from '#/api/edu/attachment';

const props = defineProps<{
  modelValue?: string;
  hint?: string;
}>();
const emit = defineEmits(['update:modelValue']);

const files = ref<AttachmentAPI.Attachment[]>([]);
const uploading = ref(false);

watch(
  () => props.modelValue,
  async (ids) => {
    const v = (ids || '').trim();
    files.value = v ? ((await AttachmentAPI.listByIds(v)) ?? []) : [];
  },
  { immediate: true },
);

const fileList = computed(() =>
  files.value.map((f) => ({
    uid: String(f.id),
    name: `${f.originalName}（${AttachmentAPI.fmtSize(f.fileSize)}）`,
    status: 'done' as const,
  })),
);

async function customRequest(opt: any) {
  uploading.value = true;
  try {
    const att = await AttachmentAPI.upload(opt.file as File);
    files.value = [...files.value, att];
    emitValue();
    opt.onSuccess?.(att);
  } catch (e) {
    opt.onError?.(e);
  } finally {
    uploading.value = false;
  }
}

function onRemove(item: any) {
  files.value = files.value.filter((f) => String(f.id) !== String(item.uid));
  emitValue();
}

function emitValue() {
  emit('update:modelValue', files.value.map((f) => f.id).join(','));
}
</script>

<template>
  <div>
    <a-upload
      :file-list="fileList"
      :custom-request="customRequest"
      :multiple="true"
      @remove="onRemove"
    >
      <a-button :loading="uploading">📎 上传附件</a-button>
    </a-upload>
    <div v-if="hint" class="mt-1 text-xs text-gray-400">{{ hint }}</div>
  </div>
</template>
