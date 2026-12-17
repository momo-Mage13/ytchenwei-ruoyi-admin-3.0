<script setup lang="ts">
import { ref } from 'vue';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons-vue';

import { useVbenModal } from '@vben/common-ui';
import { message } from 'ant-design-vue';

import { TeachingAPI } from '#/api/teaching';

const emit = defineEmits<{ reload: [] }>();

const uploading = ref(false);
const fileList = ref<any[]>([]);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (!isOpen) {
      // 关闭时清空文件列表
      fileList.value = [];
    }
  },
});

// 下载导入模板（后端Excel模板）
async function handleDownloadTemplate() {
  try {
    await TeachingAPI.importTemplate();
    message.success('模板下载成功');
  } catch (error: any) {
    message.error(error?.message || '模板下载失败');
  }
}

// 文件上传前的校验
function beforeUpload(file: File) {
  const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    || file.type === 'application/vnd.ms-excel';
  
  if (!isExcel) {
    message.error('只能上传 Excel 文件！');
    return false;
  }
  
  const isLt10M = file.size / 1024 / 1024 < 10;
  if (!isLt10M) {
    message.error('文件大小不能超过 10MB！');
    return false;
  }
  
  return true;
}

// 自定义上传
async function handleCustomRequest(options: any) {
  const { file, onSuccess, onError } = options;

  uploading.value = true;

  try {
    const result = await TeachingAPI.importStudents(file);
    message.success(result || '导入成功');
    onSuccess?.(null);
    modalApi.close();
    emit('reload');
  } catch (error: any) {
    const errorMsg = error?.response?.data?.msg || error?.message || '导入失败，请检查文件格式';
    message.error(errorMsg);
    onError?.(error);
  } finally {
    uploading.value = false;
  }
}

// 文件变化处理
function handleChange(info: any) {
  const { status } = info.file;
  
  if (status === 'done') {
    message.success(`${info.file.name} 文件上传成功`);
  } else if (status === 'error') {
    message.error(`${info.file.name} 文件上传失败`);
  }
}
</script>

<template>
  <Modal title="批量导入学生" class="w-[600px]" :confirm-loading="uploading" :footer="false">
    <div class="space-y-6">
      <!-- 下载模板 -->
      <a-alert
        message="导入说明"
        description="请先下载模板，按照模板格式填写学生信息后上传。支持 .xlsx 和 .xls 格式，文件大小不超过 10MB。"
        type="info"
        show-icon
      />
      
      <div class="flex items-center gap-4">
        <span class="text-gray-700">1. 下载导入模板：</span>
        <a-button type="link" @click="handleDownloadTemplate">
          <template #icon>
            <DownloadOutlined />
          </template>
          下载模板
        </a-button>
      </div>
      
      <!-- 上传文件 -->
      <div>
        <span class="text-gray-700 block mb-2">2. 上传填写好的文件：</span>
        <a-upload
          v-model:file-list="fileList"
          :before-upload="beforeUpload"
          :custom-request="handleCustomRequest"
          :max-count="1"
          accept=".xlsx,.xls"
          @change="handleChange"
        >
          <a-button :loading="uploading" type="primary">
            <template #icon>
              <UploadOutlined />
            </template>
            选择文件
          </a-button>
        </a-upload>
      </div>
      
      <!-- 注意事项 -->
      <a-alert
        message="注意事项"
        type="warning"
        show-icon
      >
        <template #description>
          <ul class="text-sm space-y-1 ml-4">
            <li>• 学号为必填项，且不能重复</li>
            <li>• 姓名为必填项</li>
            <li>• 性别：1表示男，0表示女</li>
            <li>• 状态：1表示在读，0表示休学，2表示毕业</li>
            <li>• 如果学号已存在，将会更新该学生信息</li>
          </ul>
        </template>
      </a-alert>
    </div>
  </Modal>
</template>
