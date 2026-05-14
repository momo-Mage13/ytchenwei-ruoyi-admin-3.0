pnpm dev:antd
<template>
  <div class="count-card" :class="{ 'is-hover': hoverable }">
    <div class="count-header">
      <div class="count-title">
        <slot name="icon">
          <span v-if="icon" class="count-icon">
            <component :is="icon" />
          </span>
        </slot>
        <span>{{ title }}</span>
      </div>
      <slot name="extra" />
    </div>

    <div class="count-content">
      <div class="count-value" :style="{ color: valueColor }">
        {{ displayValue }}
      </div>
      <div v-if="subtitle" class="count-subtitle">{{ subtitle }}</div>
    </div>

    <div v-if="$slots.footer" class="count-footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';

defineOptions({
  name: 'CountCard',
});

const props = withDefaults(
  defineProps<{
    title: string;
    value: number | string;
    subtitle?: string;
    icon?: Component;
    valueColor?: string;
    hoverable?: boolean;
    prefix?: string;
    suffix?: string;
  }>(),
  {
    subtitle: '',
    icon: undefined,
    valueColor: '',
    hoverable: false,
    prefix: '',
    suffix: '',
  },
);

const displayValue = computed(() => {
  return `${props.prefix}${props.value}${props.suffix}`;
});
</script>

<style scoped>
.count-card {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
  transition: all 0.3s;
}

.count-card.is-hover:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.count-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.count-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-color-secondary);
}

.count-icon {
  font-size: 18px;
}

.count-content {
  margin-bottom: 12px;
}

.count-value {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
}

.count-subtitle {
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-color-secondary);
}

.count-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}
</style>
