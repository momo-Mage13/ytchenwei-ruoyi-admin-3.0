<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';

import { Page } from '@vben/common-ui';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';

import { formSchema } from './data';

const formOptions: VbenFormProps = {
  commonConfig: {
    labelWidth: 100,
    componentProps: {
      allowClear: true,
    },
  },
  schema: formSchema(),
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  showDefaultActions: false,
};

const [BasicForm, formApi] = useVbenForm(formOptions);

async function handleSubmit() {
  try {
    const values = await formApi.validate();
    console.log('表单数据:', values);
    message.success('表单提交成功!');
  } catch (error) {
    console.error('表单验证失败:', error);
    message.error('请检查表单填写是否正确');
  }
}

async function handleReset() {
  await formApi.resetForm();
  message.info('表单已重置');
}
</script>

<template>
  <Page title="表单示例" description="这是一个包含多种表单字段的示例页面">
    <Card title="基础表单" :bordered="false">
      <BasicForm />
      <div class="mt-4 flex justify-end gap-2">
        <Button @click="handleReset">重置</Button>
        <Button type="primary" @click="handleSubmit">提交</Button>
      </div>
    </Card>
  </Page>
</template>
