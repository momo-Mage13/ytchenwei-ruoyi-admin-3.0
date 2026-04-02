<script setup lang="ts">
import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { $t } from '@vben/locales';
import { cloneDeep } from '@vben/utils';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';

import { drawerSchema } from './data';

const emit = defineEmits<{ reload: [] }>();

const isUpdate = ref(false);
const title = computed(() => {
  return isUpdate.value ? $t('pages.common.edit') : $t('pages.common.add');
});

const roleGroupType = ref('role');
const kroleGroupIds = ref<String[]>([]);

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    formItemClass: 'col-span-2',
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
  },
  schema: drawerSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [BasicDrawer, drawerApi] = useVbenDrawer({
  onCancel: handleCancel,
  onConfirm: handleConfirm,
  async onOpenChange(isOpen) {
    if (!isOpen) {
      formApi.updateSchema([
        {
          componentProps: { options: [], placeholder: '请先选择部门' },
          fieldName: 'postIds',
        },
      ]);
      return null;
    }

    drawerApi.drawerLoading(true);
    const { id } = drawerApi.getData() as { id?: number | string };
    isUpdate.value = !!id;

    // 禁用用户名、隐藏密码
    formApi.updateSchema([
      {
        componentProps: { disabled: isUpdate.value },
        fieldName: 'userName',
      },
      {
        dependencies: { show: () => !isUpdate.value, triggerFields: ['id'] },
        fieldName: 'password',
      },
    ]);

    // ======================
    // 🔴 关键修复：不请求后端
    // ======================
    if (isUpdate.value) {
      formApi.setValues({
        userName: '模拟学生',
        nickName: '模拟昵称',
        phone: '13800138000',
        email: 'test@test.com',
        sex: '0',
        status: '0',
      });
    }

    // 模拟角色/岗位
    formApi.updateSchema([
      {
        componentProps: {
          optionLabelProp: 'title',
          options: [],
        },
        fieldName: 'roleIds',
      },
      {
        componentProps: {
          options: [],
        },
        fieldName: 'postIds',
      },
    ]);

    drawerApi.drawerLoading(false);
  },
});
// ======================
// 🔴 修复：纯前端提交
// ======================
async function handleConfirm() {
  try {
    drawerApi.drawerLoading(true);
    const { valid } = await formApi.validate();
    if (!valid) return;

    const data = cloneDeep(await formApi.getValues());
    data.kroleGroupIds = kroleGroupIds.value.join(',');
    data.roleGroupType = roleGroupType.value;

    // ✅ 模拟提交成功
    message.success(isUpdate.value ? '修改成功（模拟）' : '新增成功（模拟）');

    emit('reload');
    await handleCancel();
  } catch (error) {
    console.error(error);
  } finally {
    drawerApi.drawerLoading(false);
  }
}

async function handleCancel() {
  drawerApi.close();
  await formApi.resetForm();
}
</script>

<template>
  <BasicDrawer :close-on-click-modal="false" :title="title" class="w-[600px]">
    <BasicForm />
  </BasicDrawer>
</template>
