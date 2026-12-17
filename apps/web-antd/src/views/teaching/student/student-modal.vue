<script setup lang="ts">
import { ref, computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

interface StudentFormData {
  id?: string;
  studentNo: string;
  name: string;
  gender: string;
  age?: number;
  phone?: string;
  email?: string;
  status: string;
}

const emit = defineEmits<{ reload: [] }>();

const formData = ref<StudentFormData>({
  studentNo: '',
  name: '',
  gender: '1',
  age: undefined,
  phone: '',
  email: '',
  status: '1',
});

const formRef = ref();

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    await handleSubmit();
  },
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        loadStudentDetail(data.id);
      } else {
        resetForm();
      }
    }
  },
});

const modalTitle = computed(() => {
  const data = modalApi.getData<any>();
  return data?.id ? '编辑学生' : '新增学生';
});

async function loadStudentDetail(id: string) {
  try {
    const detail = await TeachingAPI.getStudentDetail(id);
    formData.value = {
      id: detail.id,
      studentNo: detail.studentNo,
      name: detail.name,
      gender: detail.gender ?? '1',
      age: detail.age,
      phone: detail.phone || '',
      email: detail.email || '',
      status: detail.status,
    };
  } catch (error) {
    message.error('加载学生详情失败');
  }
}

function resetForm() {
  formData.value = {
    studentNo: '',
    name: '',
    gender: '1',
    age: undefined,
    phone: '',
    email: '',
    status: '1',
  };
}

async function handleSubmit() {
  if (!formData.value.studentNo || !formData.value.name) {
    message.warning('请填写必填项');
    return;
  }

  try {
    await TeachingAPI.saveStudent(formData.value);
    message.success(formData.value.id ? '更新成功' : '添加成功');
    modalApi.close();
    emit('reload');
  } catch (error) {
    message.error('操作失败');
  }
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[600px]">
    <a-form ref="formRef" :model="formData" layout="vertical">
      <a-form-item label="学号" required>
        <a-input 
          v-model:value="formData.studentNo" 
          placeholder="请输入学号" 
          :disabled="!!formData.id"
        />
      </a-form-item>
      <a-form-item label="学生姓名" required>
        <a-input v-model:value="formData.name" placeholder="请输入学生姓名" />
      </a-form-item>
      <a-form-item label="性别">
        <a-radio-group v-model:value="formData.gender">
          <a-radio value="1">男</a-radio>
          <a-radio value="0">女</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="年龄">
        <a-input-number 
          v-model:value="formData.age" 
          placeholder="请输入年龄" 
          :min="1" 
          :max="150"
          style="width: 100%"
        />
      </a-form-item>
      <a-form-item label="联系电话">
        <a-input v-model:value="formData.phone" placeholder="请输入联系电话" />
      </a-form-item>
      <a-form-item label="邮箱">
        <a-input v-model:value="formData.email" placeholder="请输入邮箱地址" />
      </a-form-item>
      <a-form-item label="状态">
        <a-radio-group v-model:value="formData.status">
          <a-radio value="1">在读</a-radio>
          <a-radio value="0">休学</a-radio>
          <a-radio value="2">毕业</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </Modal>
</template>
