import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:file-text',
      order: 100,
      title: '示例中心',
    },
    name: 'DemoCenter',
    path: '/demo',
    children: [
      {
        name: 'FormDemo',
        path: '/demo/form-demo',
        component: () => import('#/views/demo/form-demo/index.vue'),
        meta: {
          icon: 'lucide:form-input',
          title: '表单示例',
        },
      },
    ],
  },
];

export default routes;
