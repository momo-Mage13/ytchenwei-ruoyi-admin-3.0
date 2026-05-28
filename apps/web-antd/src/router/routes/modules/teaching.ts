import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:graduation-cap',
      order: 40,
      title: '智慧教学',
    },
    name: 'Teaching',
    path: '/teaching',
    children: [
      {
        name: 'TeachingCourse',
        path: '/teaching/course',
        component: () => import('#/views/teaching/course/index.vue'),
        meta: {
          icon: 'lucide:book-open',
          title: '课程管理',
        },
      },
      {
        name: 'TeachingStudent',
        path: '/teaching/student',
        component: () => import('#/views/teaching/student/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: '学生管理',
        },
      },
      {
        name: 'TeachingAIAssistant',
        path: '/teaching/ai-assistant',
        component: () => import('#/views/teaching/ai-assistant/index.vue'),
        meta: {
          icon: 'lucide:bot',
          title: 'AI 助教',
        },
      },
      {
        name: 'TeachingAnalytics',
        path: '/teaching/analytics',
        component: () => import('#/views/teaching/analytics/index.vue'),
        meta: {
          icon: 'lucide:bar-chart-3',
          title: '学习分析',
        },
      },
    ],
  },
];

export default routes;
