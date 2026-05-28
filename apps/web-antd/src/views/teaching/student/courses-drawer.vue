<script setup lang="ts">
import { ref, computed } from 'vue';
import { h } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

const courseList = ref<any[]>([]);
const loading = ref(false);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        loadStudentCourses(data.id);
      }
    }
  },
});

const modalTitle = computed(() => {
  const data = modalApi.getData<any>();
  return data?.name ? `${data.name} - 选课列表` : '选课列表';
});

async function loadStudentCourses(studentId: string) {
  loading.value = true;
  try {
    // 调用API获取学生的选课列表
    const response = await TeachingAPI.getStudentEnrollmentList(studentId);
    courseList.value = response.rows || [];
  } catch (error) {
    console.error('加载选课列表失败：', error);
    message.error('加载选课列表失败');
  } finally {
    loading.value = false;
  }
}

function getStatusText(status: string) {
  const statusMap: Record<string, string> = {
    '0': '已选课',
    '1': '学习中',
    '2': '已完成',
    '3': '已退课',
  };
  return statusMap[status] || status;
}

function getStatusColor(status: string) {
  const colorMap: Record<string, string> = {
    '0': 'default',
    '1': 'processing',
    '2': 'success',
    '3': 'error',
  };
  return colorMap[status] || 'default';
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[800px]" :footer="null">
    <a-spin :spinning="loading">
      <div v-if="courseList.length > 0">
        <a-table
          :columns="[
            { title: '课程名称', dataIndex: 'courseName', key: 'courseName' },
            { title: '授课教师', dataIndex: 'teacher', key: 'teacher' },
            { 
              title: '状态', 
              key: 'status',
              customRender: ({ record }: any) => {
                return h('a-tag', { color: getStatusColor(record.status) }, getStatusText(record.status));
              }
            },
            { 
              title: '学习进度', 
              key: 'progress',
              customRender: ({ record }: any) => {
                return h('a-progress', { percent: record.progress || 0, size: 'small' });
              }
            },
            { title: '选课时间', dataIndex: 'enrollTime', key: 'enrollTime', width: 180 },
          ]"
          :data-source="courseList"
          :pagination="false"
          row-key="id"
        />
      </div>
      <a-empty v-else description="该学生暂无选课记录" />
    </a-spin>
  </Modal>
</template>
