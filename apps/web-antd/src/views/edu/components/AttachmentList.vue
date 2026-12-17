<script lang="ts" setup>
import { ref, watch } from 'vue';

import { AttachmentAPI } from '#/api/edu/attachment';

const props = defineProps<{
  /** 附件ID串（逗号分隔） */
  ids?: string;
  /** 无附件时是否显示占位文字 */
  showEmpty?: boolean;
}>();

const files = ref<AttachmentAPI.Attachment[]>([]);

watch(
  () => props.ids,
  async (ids) => {
    const v = (ids || '').trim();
    files.value = v ? ((await AttachmentAPI.listByIds(v)) ?? []) : [];
  },
  { immediate: true },
);

function onDownload(f: AttachmentAPI.Attachment) {
  AttachmentAPI.downloadAndSave(f);
}
</script>

<template>
  <div v-if="files.length > 0" class="flex flex-wrap items-center gap-2">
    <a-button
      v-for="f in files"
      :key="f.id"
      size="small"
      :title="`下载 ${f.originalName}`"
      @click="onDownload(f)"
    >
      📎 {{ f.originalName }}（{{ AttachmentAPI.fmtSize(f.fileSize) }}）
    </a-button>
  </div>
  <span v-else-if="showEmpty" class="text-xs text-gray-400">无附件</span>
</template>
