<script setup lang="ts">
import { ref, computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

import { formatDateTime } from '../../edu/components/format';

const courseDetail = ref<any>(null);
const loading = ref(false);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        loadCourseDetail(data.id);
      }
    }
  },
});

const modalTitle = computed(() => {
  return '课程详情';
});

async function loadCourseDetail(id: string) {
  loading.value = true;
  try {
    courseDetail.value = await TeachingAPI.getCourseDetail(id);
  } catch (error) {
    message.error('加载课程详情失败');
  } finally {
    loading.value = false;
  }
}

function getStatusText(status: string) {
  return status === '1' ? '已发布' : '未发布';
}

function getStatusColor(status: string) {
  return status === '1' ? 'success' : 'default';
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[700px]" :footer="false">
    <a-spin :spinning="loading">
      <div v-if="courseDetail" class="space-y-6">
        <!-- 基本信息 -->
        <a-card title="基本信息" size="small">
          <a-descriptions :column="2" bordered>
            <a-descriptions-item label="课程名称" :span="2">
              {{ courseDetail.title }}
            </a-descriptions-item>
            <a-descriptions-item label="授课教师">
              {{ courseDetail.teacher }}
            </a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="getStatusColor(courseDetail.status)">
                {{ getStatusText(courseDetail.status) }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="课程类别">
              {{ courseDetail.courseCategory || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="创建时间">
              {{ formatDateTime(courseDetail.createTime) }}
            </a-descriptions-item>
          </a-descriptions>
        </a-card>

        <!-- 课程描述 -->
        <a-card title="课程描述" size="small">
          <div class="whitespace-pre-wrap text-gray-700">
            {{ courseDetail.description || '暂无描述' }}
          </div>
        </a-card>

        <!-- 操作记录 -->
        <a-card title="操作记录" size="small">
          <a-timeline>
            <a-timeline-item v-if="courseDetail.createTime">
              <template #dot>
                <span style="font-size: 16px">➕</span>
              </template>
              <div>
                <div class="font-medium">创建课程</div>
                <div class="text-sm text-gray-500">{{ formatDateTime(courseDetail.createTime) }}</div>
              </div>
            </a-timeline-item>
            <a-timeline-item v-if="courseDetail.status === '1'">
              <template #dot>
                <span style="font-size: 16px">📢</span>
              </template>
              <div>
                <div class="font-medium">发布课程</div>
                <div class="text-sm text-gray-500">{{ formatDateTime(courseDetail.createTime) }}</div>
              </div>
            </a-timeline-item>
          </a-timeline>
        </a-card>
      </div>
      <a-empty v-else description="暂无数据" />
    </a-spin>
  </Modal>
</template>
