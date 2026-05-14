<template>
  <div class="search-container" :class="{ collapsed: isCollapsed }">
    <a-form ref="formRef" :model="model" v-bind="formProps">
      <a-row :gutter="16">
        <slot />
        
        <a-col v-if="showActions" :span="24" class="search-actions">
          <a-space>
            <slot name="actions">
              <a-button type="primary" @click="handleSearch">
                <template #icon><SearchOutlined /></template>
                搜索
              </a-button>
              <a-button @click="handleReset">
                <template #icon><ReloadOutlined /></template>
                重置
              </a-button>
              <a-button v-if="showCollapse" type="link" @click="toggleCollapse">
                {{ isCollapsed ? '展开' : '收起' }}
                <DownOutlined v-if="isCollapsed" />
                <UpOutlined v-else />
              </a-button>
            </slot>
          </a-space>
        </a-col>
      </a-row>
    </a-form>
  </div>
</template>

<script setup lang="ts">
import { DownOutlined, ReloadOutlined, SearchOutlined, UpOutlined } from '@ant-design/icons-vue';
import type { FormInstance } from 'ant-design-vue';
import { reactive, ref } from 'vue';

defineOptions({
  name: 'SearchContainer',
});

const props = withDefaults(
  defineProps<{
    modelValue?: Record<string, any>;
    formProps?: Record<string, any>;
    showActions?: boolean;
    showCollapse?: boolean;
    defaultCollapsed?: boolean;
  }>(),
  {
    modelValue: () => ({}),
    formProps: () => ({ layout: 'inline' }),
    showActions: true,
    showCollapse: true,
    defaultCollapsed: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, any>];
  search: [values: Record<string, any>];
  reset: [];
}>();

const formRef = ref<FormInstance>();
const isCollapsed = ref(props.defaultCollapsed);
const model = reactive(props.modelValue);

const handleSearch = async () => {
  try {
    await formRef.value?.validate();
    emit('search', model);
  } catch (error) {
    console.error('Validation failed:', error);
  }
};

const handleReset = () => {
  formRef.value?.resetFields();
  emit('reset');
};

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
};

defineExpose({
  formRef,
  model,
  handleSearch,
  handleReset,
});
</script>

<style scoped>
.search-container {
  padding: 16px;
  margin-bottom: 16px;
  background: var(--bg-color);
  border-radius: 4px;
}

.search-actions {
  margin-top: 8px;
  text-align: right;
}

.collapsed :deep(.ant-form-item) {
  display: none;
}

.collapsed :deep(.search-actions) {
  display: block !important;
}
</style>
