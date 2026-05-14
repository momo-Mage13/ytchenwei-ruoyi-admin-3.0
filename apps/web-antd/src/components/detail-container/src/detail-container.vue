<template>
  <div class="detail-container">
    <a-descriptions v-bind="descriptionsProps" :title="title" :column="column">
      <slot>
        <a-descriptions-item
          v-for="item in items"
          :key="item.field"
          :label="item.label"
          :span="item.span"
        >
          <template v-if="item.render">
            <component :is="item.render(getValue(item.field))" />
          </template>
          <template v-else-if="item.dictType">
            <DictTag :value="getValue(item.field)" :dict-type="item.dictType" />
          </template>
          <template v-else>
            {{ getValue(item.field) || '-' }}
          </template>
        </a-descriptions-item>
      </slot>
    </a-descriptions>
  </div>
</template>

<script setup lang="ts">
import type { DescriptionsProps } from 'ant-design-vue';
import DictTag from '@/components/dict/src/index.vue';

defineOptions({
  name: 'DetailContainer',
});

interface DetailItem {
  field: string;
  label: string;
  span?: number;
  dictType?: string;
  render?: (value: any) => any;
}

const props = withDefaults(
  defineProps<{
    data?: Record<string, any>;
    items?: DetailItem[];
    title?: string;
    column?: number;
    descriptionsProps?: Omit<DescriptionsProps, 'title' | 'column'>;
  }>(),
  {
    data: () => ({}),
    items: () => [],
    title: '',
    column: 3,
    descriptionsProps: () => ({ bordered: true }),
  },
);

const getValue = (field: string) => {
  return props.data?.[field];
};
</script>

<style scoped>
.detail-container {
  padding: 16px;
  background: var(--bg-color);
  border-radius: 4px;
}
</style>
