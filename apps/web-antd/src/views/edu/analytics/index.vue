<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Select } from 'ant-design-vue';

import { AnalyticsAPI } from '#/api/edu/analytics';
import { GradebookAPI } from '#/api/edu/gradebook';
import { TeachingAPI } from '#/api/teaching';

import { formatDateTime } from '../components/format';

const courses = ref<any[]>([]);
const courseId = ref<string | undefined>();
const overview = ref<any>({});
const progress = ref<any>({});
const students = ref<any[]>([]);
const loading = ref(false);

// 图表
const masteryRef = ref<EchartsUIType>();
const trendRef = ref<EchartsUIType>();
const { renderEcharts: renderMastery } = useEcharts(masteryRef);
const { renderEcharts: renderTrend } = useEcharts(trendRef);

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
    const [ov, km, pr, tr] = await Promise.all([
      AnalyticsAPI.classOverview(courseId.value),
      AnalyticsAPI.knowledgeMastery(courseId.value),
      AnalyticsAPI.activityProgress(courseId.value),
      AnalyticsAPI.trend(courseId.value, 14),
    ]);
    overview.value = ov;
    progress.value = pr;
    renderMastery({
      grid: { bottom: 60, containLabel: true, left: '1%', right: '1%', top: '2%' },
      series: [
        {
          data: km.map((k: any) => (k.mastery === null ? 0 : Number(k.mastery))),
          name: '掌握度',
          type: 'bar',
          itemStyle: { color: '#1677ff' },
          markLine: {
            data: [{ yAxis: 60, name: '薄弱线' }],
            lineStyle: { color: '#faad14', type: 'dashed' },
          },
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: {
        data: km.map((k: any) => k.name),
        type: 'category',
        axisLabel: { interval: 0, rotate: 30 },
      },
      yAxis: { max: 100, type: 'value' },
    });
    renderTrend({
      grid: { bottom: 0, containLabel: true, left: '1%', right: '1%', top: '2%' },
      series: [
        {
          areaStyle: {},
          data: tr.map((t: any) => t.count),
          name: '提交数',
          smooth: true,
          type: 'line',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: { data: tr.map((t: any) => t.date.slice(5)), type: 'category' },
      yAxis: { type: 'value', minInterval: 1 },
    });
    // 学生总评列表直接来自成绩册
    const gb = await GradebookAPI.view(courseId.value);
    students.value = gb.rows || [];
  } finally {
    loading.value = false;
  }
}

watch(courseId, () => loadAll());

// 学生详情
const detailOpen = ref(false);
const detail = ref<any>({});

async function openStudent(row: any) {
  detail.value = await AnalyticsAPI.studentDetail(courseId.value!, row.userId);
  detailOpen.value = true;
}
</script>

<template>
  <Page :auto-content-height="true">
    <div class="mb-4 flex items-center gap-3">
      <span class="font-medium">课程：</span>
      <Select
        v-model:value="courseId"
        :options="courses.map((c) => ({ label: c.title, value: String(c.id) }))"
        style="width: 260px"
        placeholder="选择课程"
      />
    </div>

    <!-- 总览卡片 -->
    <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      <a-card size="small">
        <a-statistic title="学生数" :value="overview.studentCount ?? 0" />
      </a-card>
      <a-card size="small">
        <a-statistic title="累计提交" :value="overview.totalSubmissions ?? 0" />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="平均分"
          :value="overview.avgScore ?? '-'"
          :precision="1"
        />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="作业提交率"
          :value="overview.homeworkSubmitRate ?? 0"
          suffix="%"
          :precision="1"
        />
      </a-card>
      <a-card size="small">
        <a-statistic
          title="实训通关率"
          :value="overview.trainingPassRate ?? 0"
          suffix="%"
          :precision="1"
        />
      </a-card>
      <a-card size="small">
        <a-statistic title="近7天活跃" :value="overview.activeStudents7d ?? 0" suffix="人" />
      </a-card>
    </div>

    <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
      <a-card size="small" title="知识点掌握度（薄弱在前，黄线=薄弱线60）">
        <EchartsUI ref="masteryRef" height="320px" />
      </a-card>
      <a-card size="small" title="提交趋势（近14天）">
        <EchartsUI ref="trendRef" height="320px" />
      </a-card>
    </div>

    <!-- 活动进度 -->
    <div class="mb-4 grid grid-cols-1 gap-4">
      <a-card size="small" title="实训关卡进度">
        <div v-for="tr in progress.trainings || []" :key="tr.trainingId" class="mb-3">
          <div class="mb-1 font-medium">
            {{ tr.name }}
            <a-tag class="ml-2" :color="tr.gateMode === 1 ? 'orange' : 'green'">
              {{ tr.gateMode === 1 ? '闯关制' : '自由' }}
            </a-tag>
          </div>
          <a-table
            :data-source="tr.stages"
            row-key="stageId"
            size="small"
            :pagination="false"
            :columns="[
              { title: '关卡', dataIndex: 'name' },
              { title: '通过人数', dataIndex: 'passedCount', width: 100, align: 'center' },
              { title: '尝试人数', dataIndex: 'attemptedCount', width: 100, align: 'center' },
              { title: '平均分', dataIndex: 'avgScore', width: 90, align: 'center' },
              { title: '通过率', key: 'rate', width: 200 },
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
        </div>
        <a-empty v-if="!(progress.trainings || []).length" description="暂无实训数据" />
      </a-card>
    </div>

    <!-- 学生列表 -->
    <a-card size="small" title="学生总评一览（点击查看个体详情）">
      <a-table
        :data-source="students"
        row-key="userId"
        size="small"
        :pagination="{ pageSize: 15 }"
        :loading="loading"
        :columns="[
          { title: '姓名', dataIndex: 'name', width: 110 },
          { title: '学号', dataIndex: 'studentNo', width: 130 },
          { title: '班级', dataIndex: 'clazz', width: 140 },
          { title: '作业分', dataIndex: 'homeworkScore', width: 90, align: 'center' },
          { title: '实训分', dataIndex: 'trainingScore', width: 90, align: 'center' },
          { title: '练习分', dataIndex: 'practiceScore', width: 90, align: 'center' },
          { title: '总评', dataIndex: 'totalScore', width: 90, align: 'center' },
          { title: '操作', key: 'action', width: 90 },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a @click="openStudent(record)">详情</a>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 学生个体详情 -->
    <a-drawer v-model:open="detailOpen" :title="`${detail.name ?? ''} 的学习档案`" width="640px">
      <a-descriptions :column="3" size="small" bordered class="mb-4">
        <a-descriptions-item label="提交数">{{ detail.totalSubmissions ?? 0 }}</a-descriptions-item>
        <a-descriptions-item label="平均分">{{ detail.avgScore ?? '-' }}</a-descriptions-item>
        <a-descriptions-item label="选择题正确">
          {{ detail.choiceCorrect ?? 0 }}/{{ detail.choiceAnswers ?? 0 }}
        </a-descriptions-item>
      </a-descriptions>

      <div class="mb-2 font-medium">实训关卡状态</div>
      <a-table
        :data-source="detail.stages || []"
        row-key="stageId"
        size="small"
        :pagination="false"
        class="mb-4"
        :columns="[
          { title: '关卡', dataIndex: 'name' },
          { title: '最好成绩', dataIndex: 'bestScore', width: 90, align: 'center' },
          { title: '次数', dataIndex: 'attempts', width: 70, align: 'center' },
          { title: '状态', key: 'passed', width: 90, align: 'center' },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'passed'">
            <a-tag :color="record.passed ? 'success' : 'error'">
              {{ record.passed ? '通过' : '未通过' }}
            </a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'bestScore'">
            {{ record.bestScore ?? '-' }}
          </template>
        </template>
      </a-table>

      <div class="mb-2 font-medium">最近提交</div>
      <a-table
        :data-source="detail.recentSubmissions || []"
        row-key="id"
        size="small"
        :pagination="false"
        :columns="[
          { title: '业务', dataIndex: 'bizType', width: 80, customRender: undefined },
          { title: '客观分', dataIndex: 'objectiveScore', width: 80, align: 'center' },
          { title: 'AI分', dataIndex: 'aiScore', width: 80, align: 'center' },
          { title: '综合/教师分', key: 'score', width: 110, align: 'center' },
          { title: '时间', key: 'submitTime', width: 170 },
        ]"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'bizType'">
            {{ ({ 1: '诊断', 2: '作业', 3: '练习', 4: '实训' } as Record<number, string>)[record.bizType] || record.bizType }}
          </template>
          <template v-else-if="column.key === 'score'">
            {{ record.teacherScore ?? record.finalScore ?? '-' }}
          </template>
          <template v-else-if="column.key === 'submitTime'">
            {{ formatDateTime(record.submitTime) }}
          </template>
          <template v-else-if="column.dataIndex === 'objectiveScore'">
            {{ record.objectiveScore ?? '-' }}
          </template>
        </template>
      </a-table>
    </a-drawer>
  </Page>
</template>
