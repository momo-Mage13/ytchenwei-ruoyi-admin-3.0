<script setup lang="ts">
import { ref, onMounted } from 'vue';

import { Page } from '@vben/common-ui';

defineOptions({
  name: 'TeachingAnalytics',
});

// 模拟统计数据
const statsData = ref({
  totalStudents: 1256,
  totalCourses: 48,
  avgScore: 82.5,
  completionRate: 87.3,
});

// 模拟课程排行数据
const courseRanking = ref([
  { name: '高等数学', students: 120, avgScore: 85, completion: 92 },
  { name: '大学英语', students: 85, avgScore: 78, completion: 88 },
  { name: '计算机基础', students: 95, avgScore: 88, completion: 95 },
  { name: '数据结构', students: 78, avgScore: 82, completion: 85 },
  { name: '操作系统', students: 65, avgScore: 80, completion: 83 },
]);

// 模拟学习趋势数据
const learningTrend = ref([
  { date: '周一', hours: 3.5, assignments: 12 },
  { date: '周二', hours: 4.2, assignments: 15 },
  { date: '周三', hours: 3.8, assignments: 10 },
  { date: '周四', hours: 5.0, assignments: 18 },
  { date: '周五', hours: 4.5, assignments: 14 },
  { date: '周六', hours: 2.8, assignments: 8 },
  { date: '周日', hours: 2.5, assignments: 6 },
]);

// AI 分析建议
const aiSuggestions = ref([
  {
    type: 'success',
    title: '整体表现优秀',
    content: '本周学生整体学习时长较上周提升15%,作业提交率达到92%,建议继续保持。',
  },
  {
    type: 'warning',
    title: '需要关注',
    content: '有23名学生学习时长低于平均水平,建议及时跟进了解情况。',
  },
  {
    type: 'info',
    title: 'AI 建议',
    content: '建议在周三增加互动环节,根据数据分析显示该天学生参与度较低。',
  },
]);

// 图表配置
const lineChartOption = ref({
  tooltip: {
    trigger: 'axis',
  },
  legend: {
    data: ['学习时长(小时)', '作业提交数'],
  },
  xAxis: {
    type: 'category',
    data: learningTrend.value.map(item => item.date),
  },
  yAxis: [
    {
      type: 'value',
      name: '学习时长',
    },
    {
      type: 'value',
      name: '作业数',
    },
  ],
  series: [
    {
      name: '学习时长(小时)',
      type: 'line',
      smooth: true,
      data: learningTrend.value.map(item => item.hours),
      itemStyle: {
        color: '#1890ff',
      },
    },
    {
      name: '作业提交数',
      type: 'line',
      smooth: true,
      yAxisIndex: 1,
      data: learningTrend.value.map(item => item.assignments),
      itemStyle: {
        color: '#52c41a',
      },
    },
  ],
});

const barChartOption = ref({
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow',
    },
  },
  legend: {
    data: ['选课人数', '平均分', '完成率'],
  },
  xAxis: {
    type: 'category',
    data: courseRanking.value.map(item => item.name),
  },
  yAxis: [
    {
      type: 'value',
      name: '人数',
    },
    {
      type: 'value',
      name: '分数/百分比',
      max: 100,
    },
  ],
  series: [
    {
      name: '选课人数',
      type: 'bar',
      data: courseRanking.value.map(item => item.students),
      itemStyle: {
        color: '#1890ff',
      },
    },
    {
      name: '平均分',
      type: 'bar',
      yAxisIndex: 1,
      data: courseRanking.value.map(item => item.avgScore),
      itemStyle: {
        color: '#faad14',
      },
    },
    {
      name: '完成率',
      type: 'bar',
      yAxisIndex: 1,
      data: courseRanking.value.map(item => item.completion),
      itemStyle: {
        color: '#52c41a',
      },
    },
  ],
});

onMounted(() => {
  // 这里可以加载真实数据
  console.log('学习分析页面已加载');
});
</script>

<template>
  <Page :auto-content-height="true" title="学习分析">
    <div class="space-y-4">
      <!-- 统计卡片 -->
      <a-row :gutter="[16, 16]">
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card>
            <a-statistic
              title="学生总数"
              :value="statsData.totalStudents"
              :value-style="{ color: '#1890ff' }"
            >
              <template #prefix>
                <span>👨‍🎓</span>
              </template>
              <template #suffix>人</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card>
            <a-statistic
              title="课程总数"
              :value="statsData.totalCourses"
              :value-style="{ color: '#52c41a' }"
            >
              <template #prefix>
                <span>📚</span>
              </template>
              <template #suffix>门</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card>
            <a-statistic
              title="平均分数"
              :value="statsData.avgScore"
              :precision="1"
              :value-style="{ color: '#faad14' }"
            >
              <template #prefix>
                <span>📊</span>
              </template>
              <template #suffix>分</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card>
            <a-statistic
              title="课程完成率"
              :value="statsData.completionRate"
              :precision="1"
              :value-style="{ color: '#f5222d' }"
            >
              <template #prefix>
                <span>✅</span>
              </template>
              <template #suffix>%</template>
            </a-statistic>
          </a-card>
        </a-col>
      </a-row>

      <!-- 图表区域 -->
      <a-row :gutter="[16, 16]">
        <a-col :xs="24" :lg="12">
          <a-card title="学习趋势分析">
            <div ref="lineChartRef" style="height: 300px">
              <apexchart
                type="line"
                height="300"
                :options="lineChartOption"
                :series="lineChartOption.series"
              />
            </div>
          </a-card>
        </a-col>
        <a-col :xs="24" :lg="12">
          <a-card title="课程对比分析">
            <div ref="barChartRef" style="height: 300px">
              <apexchart
                type="bar"
                height="300"
                :options="barChartOption"
                :series="barChartOption.series"
              />
            </div>
          </a-card>
        </a-col>
      </a-row>

      <!-- AI 分析建议 -->
      <a-card title="🤖 AI 智能分析建议">
        <a-row :gutter="[16, 16]">
          <a-col :xs="24" :md="8" v-for="(suggestion, index) in aiSuggestions" :key="index">
            <a-alert
              :type="suggestion.type as any"
              :message="suggestion.title"
              :description="suggestion.content"
              show-icon
            />
          </a-col>
        </a-row>
      </a-card>

      <!-- 课程排行榜 -->
      <a-card title="课程排行榜">
        <a-table
          :columns="[
            { title: '排名', dataIndex: 'rank', key: 'rank', width: 80, customRender: ({ index }: any) => index + 1 },
            { title: '课程名称', dataIndex: 'name', key: 'name' },
            { title: '选课人数', dataIndex: 'students', key: 'students' },
            { title: '平均分', dataIndex: 'avgScore', key: 'avgScore' },
            { 
              title: '完成率', 
              dataIndex: 'completion', 
              key: 'completion',
              customRender: ({ text }: any) => `${text}%`
            },
          ]"
          :data-source="courseRanking"
          :pagination="false"
          row-key="name"
        />
      </a-card>

      <!-- 学生表现分析 -->
      <a-card title="学生表现分布">
        <a-row :gutter="16">
          <a-col :span="6">
            <a-progress type="dashboard" :percent="25" status="exception">
              <template #format="percent">
                <span class="text-lg">{{ percent }}%</span>
                <div class="text-xs text-gray-500">待改进</div>
              </template>
            </a-progress>
          </a-col>
          <a-col :span="6">
            <a-progress type="dashboard" :percent="35" status="normal">
              <template #format="percent">
                <span class="text-lg">{{ percent }}%</span>
                <div class="text-xs text-gray-500">良好</div>
              </template>
            </a-progress>
          </a-col>
          <a-col :span="6">
            <a-progress type="dashboard" :percent="30" status="active">
              <template #format="percent">
                <span class="text-lg">{{ percent }}%</span>
                <div class="text-xs text-gray-500">优秀</div>
              </template>
            </a-progress>
          </a-col>
          <a-col :span="6">
            <a-progress type="dashboard" :percent="10" status="success">
              <template #format="percent">
                <span class="text-lg">{{ percent }}%</span>
                <div class="text-xs text-gray-500">卓越</div>
              </template>
            </a-progress>
          </a-col>
        </a-row>
      </a-card>
    </div>
  </Page>
</template>

<style scoped>
.text-lg {
  font-size: 1.125rem;
  font-weight: 600;
}
.text-xs {
  font-size: 0.75rem;
}
.text-gray-500 {
  color: #6b7280;
}
</style>
