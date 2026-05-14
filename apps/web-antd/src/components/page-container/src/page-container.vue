<template>
  <div class="page-container">
    <div v-if="$slots.header || title" class="page-header">
      <slot name="header">
        <h2 class="page-title">{{ title }}</h2>
      </slot>
    </div>
    
    <div v-if="$slots.extra" class="page-extra">
      <slot name="extra" />
    </div>
    
    <div class="page-content">
      <slot />
    </div>
    
    <div v-if="$slots.footer" class="page-footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  name: 'PageContainer',
});

defineProps<{
  title?: string;
}>();
</script>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  background: var(--bg-color);
}

.page-header {
  margin-bottom: 16px;
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-color-base);
}

.page-extra {
  margin-bottom: 16px;
}

.page-content {
  flex: 1;
  overflow: auto;
}

.page-footer {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}
</style>
