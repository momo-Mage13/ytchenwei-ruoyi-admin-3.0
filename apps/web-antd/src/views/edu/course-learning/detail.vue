<script lang="ts" setup>
import type { CourseCenterApi } from '#/api/edu/courseCenter';

import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';
import { useRoute, useRouter } from 'vue-router';

import { AttachmentAPI } from '#/api/edu/attachment';
import { CourseCenterApi as Cc } from '#/api/edu/courseCenter';
import { HomeworkAPI } from '#/api/edu/homework';
import { TrainingAPI } from '#/api/edu/training';

import CourseGraphCanvas from '../components/CourseGraphCanvas.vue';
import HomeworkSubmitDrawer from '../components/HomeworkSubmitDrawer.vue';
import { formatDateTime } from '../components/format';

const route = useRoute();
const router = useRouter();

const courseId = computed(() => String(route.query.id || ''));
const detail = ref<CourseCenterApi.MyCourseDetail | null>(null);
const loading = ref(false);
const activeTab = ref('material');

// 图谱
const graphNodes = ref<CourseCenterApi.GraphNode[]>([]);
const graphEdges = ref<CourseCenterApi.GraphEdge[]>([]);

// 课程实训
const trainings = ref<any[]>([]);

// 作业提交抽屉
const submitOpen = ref(false);
const currentHomework = ref<Record<string, any>>({});

onMounted(load);

async function load() {
  if (!courseId.value) return;
  loading.value = true;
  try {
    detail.value = await Cc.myCourseDetail(courseId.value);
    try {
      graphNodes.value = detail.value.graph?.nodes
        ? JSON.parse(detail.value.graph.nodes)
        : [];
      graphEdges.value = detail.value.graph?.edges
        ? JSON.parse(detail.value.graph.edges)
        : [];
    } catch {
      graphNodes.value = [];
      graphEdges.value = [];
    }
  } catch (error: any) {
    message.error(error?.message || '加载课程详情失败');
  } finally {
    loading.value = false;
  }
  try {
    trainings.value = (await TrainingAPI.myList(courseId.value)) || [];
  } catch {
    trainings.value = [];
  }
}

function enterTraining(t: Record<string, any>) {
  router.push({
    path: '/student/workbench',
    query: { trainingId: t.id, courseId: courseId.value },
  });
}

const groupedMaterials = computed(() => {
  const groups: Array<{
    key: string;
    label: string;
    items: CourseCenterApi.CourseMaterial[];
  }> = [];
  const byCat = new Map<string, CourseCenterApi.CourseMaterial[]>();
  for (const m of detail.value?.materials || []) {
    const list = byCat.get(m.category) || [];
    list.push(m);
    byCat.set(m.category, list);
  }
  for (const [cat, label] of Object.entries(Cc.MATERIAL_CATEGORY)) {
    const items = byCat.get(cat) || [];
    if (items.length > 0) groups.push({ key: cat, label, items });
  }
  return groups;
});

function downloadMaterial(row: CourseCenterApi.CourseMaterial) {
  if (!row.attachmentId) return;
  AttachmentAPI.downloadAndSave({
    id: row.attachmentId,
    originalName: row.fileName || row.title,
  });
}

function goQa() {
  if (!detail.value?.knowledgeId) {
    message.warning('本课程尚未开通智能答疑');
    return;
  }
  router.push({
    path: '/student/qa',
    query: {
      knowledgeId: String(detail.value.knowledgeId),
      kbName: detail.value.kb?.kname || detail.value.courseName + '课程知识库',
    },
  });
}

async function refreshHomework() {
  if (!detail.value) return;
  try {
    detail.value.homework =
      (await HomeworkAPI.myList(courseId.value)) || [];
  } catch {
    // 忽略刷新失败
  }
}

function openSubmit(row: Record<string, any>) {
  currentHomework.value = row;
  submitOpen.value = true;
}

function daysLeft(ms?: number | string) {
  if (!ms) return Number.NaN;
  return Math.ceil(
    (new Date(ms).getTime() - Date.now()) / 86_400_000,
  );
}
</script>

<template>
  <Page :auto-content-height="true">
    <a-spin :spinning="loading">
      <div v-if="detail" class="space-y-4">
        <!-- 课程头部 -->
        <a-card size="small">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="mr-2 text-lg font-semibold">
                {{ detail.courseName }}
              </span>
              <a-tag v-if="detail.courseCategory" color="blue">
                {{ detail.courseCategory }}
              </a-tag>
              <a-tag v-if="detail.courseCode">{{ detail.courseCode }}</a-tag>
              <span class="ml-2 text-sm text-gray-500">
                教师：{{ detail.teacher || '-' }} · {{ detail.courseHour ?? '-' }} 学时
              </span>
            </div>
            <a-button
              type="primary"
              :disabled="!detail.knowledgeId"
              @click="goQa"
            >
              课程答疑
            </a-button>
          </div>
          <p v-if="detail.courseIntro" class="mt-2 mb-0 text-xs text-gray-500">
            {{ detail.courseIntro }}
          </p>
        </a-card>

        <a-tabs v-model:activeKey="activeTab">
          <!-- 配套资料 -->
          <a-tab-pane key="material" tab="配套资料">
            <a-empty
              v-if="groupedMaterials.length === 0"
              description="教师尚未上传配套资料"
            />
            <div v-else class="space-y-4">
              <a-card
                v-for="group in groupedMaterials"
                :key="group.key"
                :title="`${group.label}（${group.items.length}）`"
                size="small"
              >
                <a-list
                  :data-source="group.items"
                  size="small"
                  :pagination="false"
                >
                  <template #renderItem="{ item }">
                    <a-list-item>
                      <a-list-item-meta :title="item.title">
                        <template #description>
                          <span v-if="item.fileName">
                            {{ item.fileName }}
                            <span class="ml-1 text-xs text-gray-400">
                              {{ AttachmentAPI.fmtSize(item.fileSize || 0) }}
                            </span>
                          </span>
                        </template>
                      </a-list-item-meta>
                      <template #actions>
                        <a-button
                          v-if="item.attachmentId"
                          size="small"
                          type="link"
                          @click="downloadMaterial(item)"
                        >
                          下载
                        </a-button>
                        <span v-else class="text-xs text-gray-400">
                          暂无附件
                        </span>
                      </template>
                    </a-list-item>
                  </template>
                </a-list>
              </a-card>
            </div>
          </a-tab-pane>

          <!-- 知识图谱 -->
          <a-tab-pane key="graph" tab="知识图谱">
            <CourseGraphCanvas
              v-if="graphNodes.length > 0"
              :nodes="graphNodes"
              :edges="graphEdges"
              :height="480"
            />
            <a-empty
              v-else
              description="本课程暂无知识图谱，可请教师在课程内容管理中构建"
            />
          </a-tab-pane>

          <!-- 课程实训 -->
          <a-tab-pane key="training" tab="课程实训">
            <div
              v-if="trainings.length > 0"
              class="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <a-card
                v-for="t in trainings"
                :key="t.id"
                size="small"
                class="flex flex-col"
              >
                <template #title>
                  <span class="text-base">{{ t.name }}</span>
                </template>
                <template #extra>
                  <a-tag :color="t.gateMode === 1 ? 'orange' : 'green'">
                    {{ t.gateMode === 1 ? '闯关制' : '自由模式' }}
                  </a-tag>
                </template>
                <div class="mb-3 flex items-center gap-4 text-xs text-gray-400">
                  <span>{{ t.stageCount }} 关</span>
                  <span>已过 {{ t.passedCount ?? 0 }} 关</span>
                  <span v-if="t.hours">{{ t.hours }} 学时</span>
                  <span>难度 {{ '★'.repeat(Number(t.difficulty ?? 1)) }}</span>
                </div>
                <div class="mb-3 flex items-center gap-3">
                  <a-progress
                    class="flex-1"
                    :percent="Number(t.progress ?? 0)"
                    :status="
                      Number(t.progress ?? 0) >= 100 ? 'success' : 'active'
                    "
                    size="small"
                  />
                  <span class="text-sm font-medium">
                    {{ t.progress ?? 0 }}%
                  </span>
                </div>
                <a-button type="primary" block @click="enterTraining(t)">
                  {{ Number(t.progress ?? 0) >= 100 ? '复习巩固' : '进入工作台' }}
                </a-button>
              </a-card>
            </div>
            <a-empty v-else description="本课程暂无已发布实训" />
          </a-tab-pane>

          <!-- 课程作业 -->
          <a-tab-pane key="homework" tab="课程作业">
            <a-table
              :data-source="detail.homework"
              row-key="id"
              size="small"
              :pagination="false"
              :columns="[
                { title: '作业', dataIndex: 'title' },
                { title: '布置时间', key: 'assign', width: 160 },
                { title: '截止时间', key: 'deadline', width: 170 },
                { title: '状态', key: 'st', width: 90, align: 'center' },
                { title: '最好成绩', key: 'best', width: 90, align: 'center' },
                { title: '操作', key: 'action', width: 110, align: 'center' },
              ]"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'assign'">
                  {{ formatDateTime(record.startTime || record.createTime) }}
                </template>
                <template v-else-if="column.key === 'deadline'">
                  {{ formatDateTime(record.deadline) }}
                  <a-tag
                    v-if="!record.submitted && !Number.isNaN(daysLeft(record.deadline)) && daysLeft(record.deadline) < 3"
                    color="red"
                    class="ml-1"
                  >
                    {{
                      daysLeft(record.deadline) >= 0
                        ? `剩${daysLeft(record.deadline)}天`
                        : '已截止'
                    }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'st'">
                  <a-tag v-if="!record.submitted" color="warning">未提交</a-tag>
                  <a-tag v-else-if="record.reviewed" color="success">
                    已批阅
                  </a-tag>
                  <a-tag v-else color="processing">已提交</a-tag>
                </template>
                <template v-else-if="column.key === 'best'">
                  <span
                    :class="
                      Number(record.bestScore) >= 60
                        ? 'text-green-600'
                        : 'text-red-500'
                    "
                  >
                    {{ record.bestScore ?? '-' }}
                  </span>
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-button
                    size="small"
                    type="primary"
                    ghost
                    @click="openSubmit(record)"
                  >
                    {{ record.submitted ? '再次提交' : '去提交' }}
                  </a-button>
                </template>
              </template>
            </a-table>
          </a-tab-pane>
        </a-tabs>
      </div>
      <a-empty v-else-if="!loading" description="课程不存在或未选修" />
    </a-spin>

    <HomeworkSubmitDrawer
      v-model:open="submitOpen"
      :homework="currentHomework"
      @submitted="refreshHomework"
    />
  </Page>
</template>
