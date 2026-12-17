<script setup lang="ts">
import { ref, computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

import { formatDateTime } from '../../edu/components/format';

const studentDetail = ref<any>(null);
const loading = ref(false);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        loadStudentDetail(data.id);
      }
    }
  },
});

const modalTitle = computed(() => {
  return '学生详情';
});

async function loadStudentDetail(id: string) {
  loading.value = true;
  try {
    studentDetail.value = await TeachingAPI.getStudentDetail(id);
  } catch (error) {
    message.error('加载学生详情失败');
  } finally {
    loading.value = false;
  }
}

function getGenderText(gender: string) {
  return gender === '1' ? '男' : '女';
}

function getStatusText(status: string) {
  const statusMap: Record<string, string> = {
    '1': '在读',
    '0': '休学',
    '2': '毕业',
  };
  return statusMap[status] || status;
}

function getStatusColor(status: string) {
  const colorMap: Record<string, string> = {
    '1': 'success',
    '0': 'warning',
    '2': 'default',
  };
  return colorMap[status] || 'default';
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[700px]" :footer="false">
    <a-spin :spinning="loading">
      <div v-if="studentDetail" class="space-y-6">
        <!-- 基本信息 -->
        <a-card title="基本信息" size="small">
          <a-descriptions :column="2" bordered>
            <a-descriptions-item label="学号">
              {{ studentDetail.studentNo }}
            </a-descriptions-item>
            <a-descriptions-item label="姓名">
              {{ studentDetail.name }}
            </a-descriptions-item>
            <a-descriptions-item label="性别">
              <a-tag :color="getGenderText(studentDetail.gender) === '男' ? 'blue' : 'pink'">
                {{ getGenderText(studentDetail.gender) }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="年龄">
              {{ studentDetail.age || '-' }} 岁
            </a-descriptions-item>
            <a-descriptions-item label="联系电话">
              {{ studentDetail.phone || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="邮箱">
              {{ studentDetail.email || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="getStatusColor(studentDetail.status)">
                {{ getStatusText(studentDetail.status) }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="创建时间">
              {{ formatDateTime(studentDetail.createTime) }}
            </a-descriptions-item>
          </a-descriptions>
        </a-card>

        <!-- 学习统计 -->
        <a-card title="学习统计" size="small">
          <a-row :gutter="[16, 16]">
            <a-col :span="8">
              <a-statistic title="选课总数" :value="0">
                <template #suffix>门</template>
              </a-statistic>
            </a-col>
            <a-col :span="8">
              <a-statistic title="已完成" :value="0" :value-style="{ color: '#52c41a' }">
                <template #suffix>门</template>
              </a-statistic>
            </a-col>
            <a-col :span="8">
              <a-statistic title="学习中" :value="0" :value-style="{ color: '#1890ff' }">
                <template #suffix>门</template>
              </a-statistic>
            </a-col>
          </a-row>
        </a-card>

        <!-- 操作记录 -->
        <a-card title="操作记录" size="small">
          <a-timeline>
            <a-timeline-item v-if="studentDetail.createTime">
              <template #dot>
                <span style="font-size: 16px">➕</span>
              </template>
              <div>
                <div class="font-medium">创建学生档案</div>
                <div class="text-sm text-gray-500">{{ formatDateTime(studentDetail.createTime) }}</div>
              </div>
            </a-timeline-item>
          </a-timeline>
        </a-card>
      </div>
      <a-empty v-else description="暂无数据" />
    </a-spin>
  </Modal>
</template>
