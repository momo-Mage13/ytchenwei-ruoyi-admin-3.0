<script setup lang="ts">
import { ref, computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

interface CourseFormData {
  id?: string;
  title: string;
  courseCode: string;
  teacher: string;
  description: string;
  status: string;
}

const emit = defineEmits<{ reload: [] }>();

const formData = ref<CourseFormData>({
  title: '',
  courseCode: '',
  teacher: '',
  description: '',
  status: '1',
});

const aiGenerating = ref(false);
const formRef = ref();

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    await handleSubmit();
  },
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        loadCourseDetail(data.id);
      } else {
        resetForm();
      }
    }
  },
});

const modalTitle = computed(() => {
  const data = modalApi.getData<any>();
  return data?.id ? '编辑课程' : '新增课程';
});

async function loadCourseDetail(id: string) {
  try {
    const detail = await TeachingAPI.getCourseDetail(id);
    formData.value = {
      id: detail.id,
      title: detail.title,
      courseCode: detail.courseCode || '',
      teacher: detail.teacher,
      description: detail.description || '',
      status: detail.status,
    };
  } catch (error) {
    message.error('加载课程详情失败');
  }
}

function resetForm() {
  formData.value = {
    title: '',
    courseCode: '',
    teacher: '',
    description: '',
    status: '1',
  };
}

async function handleSubmit() {
  console.log('当前表单数据：', formData.value);
  console.log('title:', formData.value.title, '类型:', typeof formData.value.title);
  console.log('teacher:', formData.value.teacher, '类型:', typeof formData.value.teacher);
  
  if (!formData.value.title) {
    message.warning('请填写课程名称');
    return;
  }
  if (!formData.value.courseCode?.trim()) {
    message.warning('请填写课程编号');
    return;
  }
  if (!formData.value.teacher) {
    message.warning('请填写授课教师');
    return;
  }

  try {
    await TeachingAPI.saveCourse(formData.value);
    message.success(formData.value.id ? '更新成功' : '添加成功');
    modalApi.close();
    emit('reload');
  } catch (error: any) {
    console.error('保存失败：', error);
    const errorMsg = error?.response?.data?.msg || error?.message || '操作失败';
    message.error(errorMsg);
  }
}

async function handleAIGenerate() {
  if (!formData.value.title) {
    message.warning('请先输入课程名称');
    return;
  }

  aiGenerating.value = true;

  try {
    const outline = await TeachingAPI.generateOutline(formData.value.title, formData.value.description);
    formData.value.description = outline || '';
    message.success('AI 生成课程大纲成功！');
  } catch (error: any) {
    message.error(error?.message || 'AI 生成失败，请重试');
  } finally {
    aiGenerating.value = false;
  }
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[600px]">
    <a-form ref="formRef" :model="formData" layout="vertical">
      <a-form-item label="课程名称" required>
        <a-input v-model:value="formData.title" placeholder="请输入课程名称" />
      </a-form-item>
      <a-form-item label="课程编号" required>
        <a-input
          v-model:value="formData.courseCode"
          placeholder="请输入课程编号，如 PRG101"
        />
      </a-form-item>
      <a-form-item label="授课教师" required>
        <a-input v-model:value="formData.teacher" placeholder="请输入教师姓名" />
      </a-form-item>
      <a-form-item label="课程描述">
        <div class="space-y-2">
          <a-textarea
            v-model:value="formData.description"
            placeholder="请输入课程描述"
            :rows="4"
          />
          <a-button
            size="small"
            :loading="aiGenerating"
            @click="handleAIGenerate"
          >
            ✨ AI 生成课程描述
          </a-button>
        </div>
      </a-form-item>
      <a-form-item label="状态">
        <a-radio-group v-model:value="formData.status">
          <a-radio value="1">已发布</a-radio>
          <a-radio value="0">未发布</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </Modal>
</template>
