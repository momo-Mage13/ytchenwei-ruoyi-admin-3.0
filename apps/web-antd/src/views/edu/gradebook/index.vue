<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { message, Select } from 'ant-design-vue';

import { GradebookAPI } from '#/api/edu/gradebook';
import { TeachingAPI } from '#/api/teaching';
import { commonDownloadExcel } from '#/utils/file/download';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const activeTab = ref('view');
const loading = ref(false);

const view = ref<any>({});
const trainingViewData = ref<any>({});
const cfgForm = reactive<any>({});
const savingCfg = ref(false);

const distRef = ref<EchartsUIType>();
const { renderEcharts: renderDist } = useEcharts(distRef);

onMounted(async () => {
  const page = await TeachingAPI.getCourseList({ pageNum: 1, pageSize: 100 });
  courses.value = page.rows || [];
  if (courses.value.length > 0) {
    courseId.value = String(courses.value[0]!.id);
    await loadAll();
  }
});

async function loadAll() {
  if (!courseId.value) return;
  loading.value = true;
  try {
    const [v, tv, cfg] = await Promise.all([
      GradebookAPI.view(courseId.value),
      GradebookAPI.trainingView(courseId.value),
      GradebookAPI.getConfig(courseId.value),
    ]);
    view.value = v;
    trainingViewData.value = tv;
    Object.assign(cfgForm, cfg, { courseId: courseId.value });
    renderDist({
      series: [
        {
          barMaxWidth: 60,
          data: (v.distribution || []).map((d: any) => d.count),
          name: '人数',
          type: 'bar',
          itemStyle: { color: '#1677ff' },
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: {
        data: (v.distribution || []).map((d: any) => d.label),
        type: 'category',
      },
      yAxis: { type: 'value', minInterval: 1 },
      grid: { bottom: 0, containLabel: true, left: '1%', right: '1%', top: '5%' },
    });
  } finally {
    loading.value = false;
  }
}

async function saveConfig() {
  const sum =
    Number(cfgForm.homeworkWeight) +
    Number(cfgForm.trainingWeight) +
    Number(cfgForm.practiceWeight);
  if (sum !== 100) {
    message.warning(`三项权重之和必须为100，当前为${sum}`);
    return;
  }
  savingCfg.value = true;
  try {
    await GradebookAPI.saveConfig({
      courseId: courseId.value!,
      homeworkWeight: Number(cfgForm.homeworkWeight),
      trainingWeight: Number(cfgForm.trainingWeight),
      practiceWeight: Number(cfgForm.practiceWeight),
    });
    message.success('权重已保存，成绩册将按新权重计算');
    await loadAll();
  } finally {
    savingCfg.value = false;
  }
}

function handleExport() {
  commonDownloadExcel(
    () => GradebookAPI.exportExcel(courseId.value!),
    '课程成绩册',
    {},
  );
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 260px"
        placeholder="选择课程"
        @change="loadAll()"
      />
      <a-button
        type="primary"
        v-access:code="['education:gradebook:export']"
        @click="handleExport"
      >
        导出Excel
      </a-button>
    </div>

    <a-tabs v-model:active-key="activeTab">
      <a-tab-pane key="view" tab="成绩册">
        <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <a-card size="small" title="总评分布" class="lg:col-span-2">
            <EchartsUI ref="distRef" height="240px" />
          </a-card>
          <a-card size="small" title="当前权重">
            <a-descriptions :column="1" size="small">
              <a-descriptions-item label="作业权重">
                {{ view.weights?.homeworkWeight ?? '-' }}%
              </a-descriptions-item>
              <a-descriptions-item label="实训权重">
                {{ view.weights?.trainingWeight ?? '-' }}%
              </a-descriptions-item>
              <a-descriptions-item label="练习权重">
                {{ view.weights?.practiceWeight ?? '-' }}%
              </a-descriptions-item>
              <a-descriptions-item label="学生数">
                {{ view.studentCount ?? 0 }}
              </a-descriptions-item>
            </a-descriptions>
            <div class="text-xs text-gray-400">
              各分项按学习档案自动计算：未提交按0分计
            </div>
          </a-card>
        </div>

        <a-table
          :data-source="view.rows || []"
          row-key="userId"
          size="small"
          :loading="loading"
          :pagination="{ pageSize: 20 }"
          :columns="[
            { title: '排名', dataIndex: 'rank', width: 70, align: 'center' },
            { title: '学号', dataIndex: 'studentNo', width: 130 },
            { title: '姓名', dataIndex: 'name', width: 100 },
            { title: '班级', dataIndex: 'clazz', width: 140 },
            { title: '作业分', dataIndex: 'homeworkScore', width: 90, align: 'center' },
            { title: '实训分', dataIndex: 'trainingScore', width: 90, align: 'center' },
            { title: '练习分', dataIndex: 'practiceScore', width: 90, align: 'center' },
            { title: '总评', key: 'total', width: 100, align: 'center' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'total'">
              <span
                :class="
                  Number(record.totalScore) >= 60 ? 'font-semibold text-green-600' : 'font-semibold text-red-500'
                "
              >
                {{ record.totalScore }}
              </span>
            </template>
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="training" tab="按实训视图（期末实训汇总分析）">
        <div v-for="tr in trainingViewData.trainings || []" :key="tr.trainingId" class="mb-4">
          <a-card size="small">
            <template #title>
              {{ tr.name }}
              <a-tag class="ml-2" color="blue">{{ tr.stageCount }} 关</a-tag>
              <a-tag color="green">平均通过率 {{ tr.avgPassRate ?? '-' }}%</a-tag>
            </template>
            <a-table
              :data-source="tr.stages"
              row-key="stageId"
              size="small"
              :pagination="false"
              :columns="[
                { title: '关卡', dataIndex: 'name' },
                { title: '过关分', dataIndex: 'passScore', width: 80, align: 'center' },
                { title: '通过', dataIndex: 'passedCount', width: 80, align: 'center' },
                { title: '班级人数', dataIndex: 'studentCount', width: 90, align: 'center' },
                { title: '通过率', key: 'rate', width: 220 },
                { title: '平均分', dataIndex: 'avgScore', width: 90, align: 'center' },
              ]"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'rate'">
                  <a-progress
                    :percent="Number(record.passRate ?? 0)"
                    :status="Number(record.passRate ?? 0) < 40 ? 'exception' : 'active'"
                    size="small"
                  />
                </template>
                <template v-else-if="column.dataIndex === 'avgScore'">
                  {{ record.avgScore ?? '-' }}
                </template>
              </template>
            </a-table>
          </a-card>
        </div>
        <a-empty
          v-if="!(trainingViewData.trainings || []).length"
          description="暂无已发布实训"
        />
      </a-tab-pane>

      <a-tab-pane key="config" tab="权重设置">
        <a-card size="small" class="max-w-xl">
          <a-form layout="vertical">
            <a-form-item label="作业权重(%)">
              <a-input-number v-model:value="cfgForm.homeworkWeight" :min="0" :max="100" class="w-full" />
            </a-form-item>
            <a-form-item label="实训权重(%)">
              <a-input-number v-model:value="cfgForm.trainingWeight" :min="0" :max="100" class="w-full" />
            </a-form-item>
            <a-form-item label="练习权重(%)">
              <a-input-number v-model:value="cfgForm.practiceWeight" :min="0" :max="100" class="w-full" />
            </a-form-item>
            <a-button
              type="primary"
              :loading="savingCfg"
              v-access:code="['education:gradebook:edit']"
              @click="saveConfig"
            >
              保存权重
            </a-button>
          </a-form>
        </a-card>
      </a-tab-pane>
    </a-tabs>
  </Page>
</template>
