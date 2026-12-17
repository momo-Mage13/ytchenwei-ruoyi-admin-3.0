<script lang="ts" setup>
import type { CourseCenterApi } from '#/api/edu/courseCenter';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';
import { useRouter } from 'vue-router';

import { CourseCenterApi as Cc } from '#/api/edu/courseCenter';

import { formatDateTime } from '../components/format';

const router = useRouter();
const courses = ref<CourseCenterApi.MyCourse[]>([]);
const loading = ref(false);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    courses.value = (await Cc.myCourses()) || [];
  } catch {
    message.error('加载我的课程失败');
  } finally {
    loading.value = false;
  }
}

function enterCourse(course: CourseCenterApi.MyCourse) {
  router.push({ path: '/student/detail', query: { id: course.id } });
}

const graphReady: Record<string, string> = {
  '0': 'default',
  '1': 'processing',
  '2': 'success',
  '3': 'error',
};
</script>

<template>
  <Page :auto-content-height="true" title="课程学习" description="我选修的课程：课件下载、课程答疑、知识图谱与课程作业">
    <a-spin :spinning="loading">
      <a-empty
        v-if="courses.length === 0"
        description="暂无选修课程，请联系任课教师将你加入课程名单"
        class="mt-16"
      />
      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <a-card
          v-for="course in courses"
          :key="course.id"
          hoverable
          class="course-card"
          @click="enterCourse(course)"
        >
          <template #title>
            <span class="text-base">{{ course.courseName }}</span>
            <a-tag v-if="course.courseCategory" color="blue" class="ml-2">
              {{ course.courseCategory }}
            </a-tag>
          </template>
          <template #extra>
            <a-tag :color="graphReady[course.graphStatus || '0']">
              {{ course.graphStatus === '2' ? '图谱已就绪' : '无图谱' }}
            </a-tag>
          </template>
          <a-descriptions :column="2" size="small" class="mt-1">
            <a-descriptions-item label="教师">
              {{ course.teacher || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="学时">
              {{ course.courseHour ?? '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="课件资料">
              {{ course.materialCount }} 份
            </a-descriptions-item>
            <a-descriptions-item label="课程作业">
              {{ course.homeworkCount }} 个
            </a-descriptions-item>
          </a-descriptions>
          <p class="mt-2 mb-2 line-clamp-2 text-xs text-gray-500">
            {{ course.courseIntro || '暂无课程简介' }}
          </p>
          <div class="text-right text-xs text-gray-400">
            选课时间：{{ formatDateTime(course.enrollTime) || '-' }}
          </div>
        </a-card>
      </div>
    </a-spin>
  </Page>
</template>
