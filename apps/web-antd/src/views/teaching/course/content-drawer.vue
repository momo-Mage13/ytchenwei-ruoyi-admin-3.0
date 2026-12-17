<script setup lang="ts">
import type { CourseCenterApi } from '#/api/edu/courseCenter';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';
import { message, Modal as AntModal } from 'ant-design-vue';

import { AttachmentAPI } from '#/api/edu/attachment';
import { CourseCenterApi as Cc } from '#/api/edu/courseCenter';
import { TrainingAPI } from '#/api/edu/training';
import { TeachingAPI } from '#/api/teaching';

import { formatDateTime } from '../../edu/components/format';
import CourseGraphCanvas from '../../edu/components/CourseGraphCanvas.vue';
import TrainingEditModal from '../../edu/components/TrainingEditModal.vue';

const emit = defineEmits<{ reload: [] }>();

const courseId = ref('');
const courseName = ref('');
const activeTab = ref('material');

// ===== 配套资料 =====
const materials = ref<CourseCenterApi.CourseMaterial[]>([]);
const materialLoading = ref(false);
const uploadForm = ref({
  category: 'courseware',
  title: '',
  sort: 0,
  syncKb: true,
});
const uploadFile = ref<File | null>(null);
const uploading = ref(false);

// ===== 知识库 =====
const kbInfo = ref<CourseCenterApi.KbInfo | null>(null);
const kbDocs = ref<Array<{ id: string; docName: string; createTime?: string }>>(
  [],
);
const kbFile = ref<File | null>(null);
const kbUploading = ref(false);

// ===== 知识图谱 =====
const graph = ref<CourseCenterApi.CourseGraph | null>(null);
const graphNodes = ref<CourseCenterApi.GraphNode[]>([]);
const graphEdges = ref<CourseCenterApi.GraphEdge[]>([]);
const graphBuilding = ref(false);
const graphLayout = ref<'force' | 'circular' | 'dagre' | 'radial'>('force');
const graphCanvasRef = ref<InstanceType<typeof CourseGraphCanvas>>();
const selectedNode = ref<CourseCenterApi.GraphNode | null>(null);

// ===== 学生名单 =====
const students = ref<CourseCenterApi.StudentRow[]>([]);
const studentLoading = ref(false);
const addableStudents = ref<CourseCenterApi.StudentRow[]>([]);
const addModalOpen = ref(false);
const selectedStudentIds = ref<string[]>([]);
const addableLoading = ref(false);

// ===== 实训项目 =====
const router = useRouter();
const trainings = ref<any[]>([]);
const trainingLoading = ref(false);
const courseOptions = ref<Array<{ label: string; value: string }>>([]);
const editModalRef = ref<InstanceType<typeof TrainingEditModal>>();

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<any>();
      if (data?.id) {
        courseId.value = data.id;
        courseName.value = data.courseName || '课程';
        activeTab.value = 'material';
        loadMaterials();
        loadKb();
        loadGraph();
        loadStudents();
        loadTrainings();
        loadCourseOptions();
      }
    }
  },
});

const modalTitle = computed(() => `课程内容管理 - ${courseName.value}`);

// ===== 配套资料 =====

async function loadMaterials() {
  materialLoading.value = true;
  try {
    materials.value = await Cc.listMaterials(courseId.value);
  } catch {
    message.error('加载配套资料失败');
  } finally {
    materialLoading.value = false;
  }
}

function beforeUpload(file: File) {
  uploadFile.value = file;
  if (!uploadForm.value.title) {
    uploadForm.value.title = file.name.replace(/\.[^.]+$/, '');
  }
  return false;
}

async function handleUploadMaterial() {
  if (!uploadFile.value) {
    message.warning('请选择要上传的文件');
    return;
  }
  if (!uploadForm.value.title?.trim()) {
    message.warning('请填写资料标题');
    return;
  }
  uploading.value = true;
  try {
    await Cc.addMaterial(
      {
        courseId: courseId.value,
        category: uploadForm.value.category,
        title: uploadForm.value.title,
        sort: uploadForm.value.sort || 0,
      },
      uploadFile.value,
      uploadForm.value.syncKb,
    );
    message.success('资料上传成功');
    uploadFile.value = null;
    uploadForm.value.title = '';
    uploadForm.value.sort = 0;
    await loadMaterials();
    await loadKb();
    emit('reload');
  } catch (error: any) {
    message.error(error?.message || '资料上传失败');
  } finally {
    uploading.value = false;
  }
}

function handleDownloadMaterial(row: CourseCenterApi.CourseMaterial) {
  if (!row.attachmentId) return;
  AttachmentAPI.downloadAndSave({
    id: row.attachmentId,
    originalName: row.fileName || row.title,
  });
}

function handleDeleteMaterial(row: CourseCenterApi.CourseMaterial) {
  AntModal.confirm({
    title: '删除资料',
    content: `确认删除资料《${row.title}》吗？（知识库中已解析的内容不受影响）`,
    okType: 'danger',
    onOk: async () => {
      await Cc.removeMaterials([row.id]);
      message.success('删除成功');
      await loadMaterials();
      emit('reload');
    },
  });
}

// ===== 知识库 =====

async function loadKb() {
  try {
    kbInfo.value = await Cc.getKbInfo(courseId.value);
    if (kbInfo.value?.knowledgeId) {
      const page = await Cc.listKbDocs(kbInfo.value.knowledgeId);
      kbDocs.value = page.rows || [];
    } else {
      kbDocs.value = [];
    }
  } catch {
    kbInfo.value = null;
  }
}

function beforeKbUpload(file: File) {
  kbFile.value = file;
  return false;
}

async function handleSyncKb() {
  if (!kbFile.value) {
    message.warning('请选择要同步的文档');
    return;
  }
  kbUploading.value = true;
  try {
    await Cc.syncKbDoc(courseId.value, kbFile.value);
    message.success('文档已同步入知识库');
    kbFile.value = null;
    await loadKb();
  } catch (error: any) {
    message.error(error?.message || '文档同步失败');
  } finally {
    kbUploading.value = false;
  }
}

// ===== 知识图谱 =====

function parseGraph(g: CourseCenterApi.CourseGraph | null) {
  graph.value = g;
  try {
    graphNodes.value = g?.nodes ? JSON.parse(g.nodes) : [];
    graphEdges.value = g?.edges ? JSON.parse(g.edges) : [];
  } catch {
    graphNodes.value = [];
    graphEdges.value = [];
  }
}

async function loadGraph() {
  try {
    parseGraph(await Cc.getCourseGraph(courseId.value));
  } catch {
    parseGraph(null);
  }
}

async function handleBuildGraph() {
  graphBuilding.value = true;
  try {
    const g = await Cc.buildCourseGraph(courseId.value);
    parseGraph(g);
    message.success(
      `图谱构建成功：${g.entityCount || 0} 个知识点，${g.relationCount || 0} 条关系`,
    );
  } catch (error: any) {
    message.error(error?.message || '图谱构建失败');
    await loadGraph();
  } finally {
    graphBuilding.value = false;
  }
}

function handleGraphLayoutChange(layout: any) {
  graphLayout.value = layout;
  graphCanvasRef.value?.updateLayout(layout);
}

function handleExportGraph() {
  graphCanvasRef.value?.exportImage();
}

const graphStatusText: Record<string, string> = {
  '0': '未构建',
  '1': '构建中',
  '2': '已就绪',
  '3': '构建失败',
};
const graphStatusColor: Record<string, string> = {
  '0': 'default',
  '1': 'processing',
  '2': 'success',
  '3': 'error',
};

// ===== 学生名单 =====

async function loadStudents() {
  studentLoading.value = true;
  try {
    students.value = await Cc.listEnrolled(courseId.value);
  } catch {
    students.value = [];
  } finally {
    studentLoading.value = false;
  }
}

async function openAddStudents() {
  addModalOpen.value = true;
  addableLoading.value = true;
  selectedStudentIds.value = [];
  try {
    addableStudents.value = await Cc.listAddable(courseId.value);
  } catch {
    addableStudents.value = [];
  } finally {
    addableLoading.value = false;
  }
}

async function handleAddStudents() {
  if (selectedStudentIds.value.length === 0) {
    message.warning('请选择要加入的学生');
    return;
  }
  try {
    await Cc.enrollStudents(courseId.value, selectedStudentIds.value);
    message.success('已加入选课名单');
    addModalOpen.value = false;
    await loadStudents();
    emit('reload');
  } catch (error: any) {
    message.error(error?.message || '加入失败');
  }
}

function handleRemoveStudent(row: CourseCenterApi.StudentRow) {
  AntModal.confirm({
    title: '移出学生',
    content: `确认将 ${row.name}（${row.studentNo}）移出本课程吗？`,
    okType: 'danger',
    onOk: async () => {
      await Cc.removeStudents(courseId.value, [row.id]);
      message.success('已移出');
      await loadStudents();
      emit('reload');
    },
  });
}

// ===== 实训项目 =====

async function loadCourseOptions() {
  if (courseOptions.value.length > 0) return;
  try {
    const page = await TeachingAPI.getCourseList({
      pageNum: 1,
      pageSize: 100,
    });
    courseOptions.value = (page.rows || []).map((c: any) => ({
      label: c.title,
      value: String(c.id),
    }));
  } catch {
    courseOptions.value = [];
  }
}

async function loadTrainings() {
  trainingLoading.value = true;
  try {
    const page = await TrainingAPI.getList({
      pageNum: 1,
      pageSize: 100,
      courseId: courseId.value,
    });
    trainings.value = page.rows || [];
  } catch {
    trainings.value = [];
  } finally {
    trainingLoading.value = false;
  }
}

function handleAddTraining() {
  editModalRef.value?.open({ courseId: courseId.value });
}

function handleEditTraining(row: any) {
  editModalRef.value?.open(row);
}

async function onTrainingSaved() {
  await loadTrainings();
  emit('reload');
}

async function handlePublishTraining(row: any) {
  await TrainingAPI.publish(row.id);
  message.success('已发布');
  await loadTrainings();
}

function handleDeleteTraining(row: any) {
  AntModal.confirm({
    title: '删除实训',
    content: `确认删除实训《${row.name}》吗？（关卡与用例将一并删除）`,
    okType: 'danger',
    onOk: async () => {
      await TrainingAPI.remove([row.id]);
      message.success('已删除');
      await loadTrainings();
      emit('reload');
    },
  });
}

function gotoTrainingAdmin() {
  modalApi.close();
  router.push({ path: '/edu/training-admin', query: { courseId: courseId.value } });
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[960px]" :footer="false">
    <a-tabs v-model:activeKey="activeTab">
      <!-- 配套资料 -->
      <a-tab-pane key="material" tab="配套资料">
        <div class="space-y-4">
          <a-card size="small" title="上传资料（可选同步入课程知识库）">
            <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
              <a-select
                v-model:value="uploadForm.category"
                :options="
                  Object.entries(Cc.MATERIAL_CATEGORY).map(([v, l]) => ({
                    value: v,
                    label: l,
                  }))
                "
              />
              <a-input
                v-model:value="uploadForm.title"
                placeholder="资料标题"
              />
              <a-input-number
                v-model:value="uploadForm.sort"
                placeholder="排序"
                class="w-full"
                :min="0"
              />
              <a-upload
                :before-upload="beforeUpload"
                :max-count="1"
                :file-list="[]"
                accept=".txt,.md,.pdf,.doc,.docx,.xls,.xlsx,.csv,.json,.zip,.rar,.7z,.png,.jpg,.ppt,.pptx"
              >
                <a-button>
                  {{ uploadFile ? uploadFile.name : '选择文件' }}
                </a-button>
              </a-upload>
            </div>
            <div class="mt-3 flex items-center justify-between">
              <a-checkbox v-model:checked="uploadForm.syncKb">
                同步解析入课程知识库（txt/md/pdf/doc(x)/xls(x)/csv/json 等文本类）
              </a-checkbox>
              <a-button
                type="primary"
                :loading="uploading"
                @click="handleUploadMaterial"
              >
                上传
              </a-button>
            </div>
          </a-card>

          <a-table
            :data-source="materials"
            :loading="materialLoading"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <a-table-column title="标题" data-index="title" />
            <a-table-column title="分类" data-index="category" :width="90">
              <template #default="{ text }">
                <a-tag>{{ Cc.MATERIAL_CATEGORY[text] || text }}</a-tag>
              </template>
            </a-table-column>
            <a-table-column title="文件" data-index="fileName">
              <template #default="{ record }">
                <span v-if="record.fileName">
                  {{ record.fileName }}
                  <span class="ml-1 text-xs text-gray-400">
                    {{ AttachmentAPI.fmtSize(record.fileSize || 0) }}
                  </span>
                </span>
                <span v-else class="text-gray-400">-</span>
              </template>
            </a-table-column>
            <a-table-column title="上传时间" data-index="createTime" :width="160">
              <template #default="{ text }">
                {{ formatDateTime(text) }}
              </template>
            </a-table-column>
            <a-table-column :width="140" title="操作">
              <template #default="{ record }">
                <a-space>
                  <a-button
                    v-if="record.attachmentId"
                    size="small"
                    type="link"
                    @click="handleDownloadMaterial(record)"
                  >
                    下载
                  </a-button>
                  <a-button
                    size="small"
                    type="link"
                    danger
                    v-access:code="['education:courseMaterial:remove']"
                    @click="handleDeleteMaterial(record)"
                  >
                    删除
                  </a-button>
                </a-space>
              </template>
            </a-table-column>
          </a-table>
        </div>
      </a-tab-pane>

      <!-- 课程知识库 -->
      <a-tab-pane key="kb" tab="课程知识库">
        <div class="space-y-4">
          <a-card size="small" title="知识库概况">
            <template #extra>
              <span class="text-xs text-gray-400">
                首次同步资料时自动创建，供智能答疑检索与图谱构建
              </span>
            </template>
            <a-descriptions :column="3" bordered size="small">
              <a-descriptions-item label="知识库">
                {{ kbInfo?.kname || '尚未创建' }}
              </a-descriptions-item>
              <a-descriptions-item label="文档数">
                {{ kbInfo?.docCount ?? 0 }}
              </a-descriptions-item>
              <a-descriptions-item label="知识片段数">
                {{ kbInfo?.fragmentCount ?? 0 }}
              </a-descriptions-item>
            </a-descriptions>
          </a-card>

          <a-card size="small" title="补充上传文档（直接解析入库）">
            <div class="flex items-center gap-3">
              <a-upload
                :before-upload="beforeKbUpload"
                :max-count="1"
                :file-list="[]"
                accept=".txt,.md,.pdf,.doc,.docx,.xls,.xlsx,.csv,.json,.log,.xml,.c,.h,.cpp,.java,.py"
              >
                <a-button>{{ kbFile ? kbFile.name : '选择文档' }}</a-button>
              </a-upload>
              <a-button
                type="primary"
                :loading="kbUploading"
                :disabled="!kbFile"
                @click="handleSyncKb"
              >
                同步入库
              </a-button>
              <span class="text-xs text-gray-400">
                同名文档会覆盖更新（重新解析分块）
              </span>
            </div>
          </a-card>

          <a-table
            :data-source="kbDocs"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <a-table-column title="文档名" data-index="docName" />
            <a-table-column title="类型" data-index="docType" :width="80" />
            <a-table-column title="入库时间" data-index="createTime" :width="160">
              <template #default="{ text }">
                {{ formatDateTime(text) }}
              </template>
            </a-table-column>
          </a-table>
        </div>
      </a-tab-pane>

      <!-- 知识图谱 -->
      <a-tab-pane key="graph" tab="知识图谱">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-3">
            <a-button
              type="primary"
              :loading="graphBuilding"
              v-access:code="['education:courseGraph:manage']"
              @click="handleBuildGraph"
            >
              {{ graph?.status === '2' ? '重新构建' : '构建图谱' }}
            </a-button>
            <a-select
              :value="graphLayout"
              style="width: 120px"
              :options="[
                { value: 'force', label: '力导向布局' },
                { value: 'circular', label: '环形布局' },
                { value: 'dagre', label: '层级布局' },
                { value: 'radial', label: '辐射布局' },
              ]"
              @change="handleGraphLayoutChange"
            />
            <a-button :disabled="graphNodes.length === 0" @click="handleExportGraph">
              导出图片
            </a-button>
            <a-tag v-if="graph" :color="graphStatusColor[graph.status]">
              {{ graphStatusText[graph.status] || graph.status }}
            </a-tag>
            <span v-if="graph?.status === '2'" class="text-xs text-gray-500">
              {{ graphNodes.length }} 个知识点 · {{ graphEdges.length }} 条关系 ·
              构建于 {{ formatDateTime(graph?.buildTime) }}
            </span>
            <span v-if="graphBuilding" class="text-xs text-blue-500">
              正在调用 AI 抽取知识点与关系，约需 1-2 分钟，请勿关闭窗口…
            </span>
          </div>

          <a-alert
            v-if="graph?.status === '3' && graph?.errorMsg"
            type="error"
            :message="`上次构建失败：${graph.errorMsg}`"
            show-icon
          />

          <CourseGraphCanvas
            v-if="graphNodes.length > 0"
            ref="graphCanvasRef"
            :nodes="graphNodes"
            :edges="graphEdges"
            :layout="graphLayout"
            :height="430"
            @node-click="(n: any) => (selectedNode = n)"
          />
          <a-empty
            v-else-if="!graphBuilding"
            description="暂无图谱，点击「构建图谱」基于课程信息、知识点与知识库文档生成"
          />

          <a-descriptions
            v-if="selectedNode"
            bordered
            size="small"
            :column="2"
            class="mt-2"
          >
            <a-descriptions-item label="知识点">
              {{ selectedNode.label }}
            </a-descriptions-item>
            <a-descriptions-item label="类型">
              {{ selectedNode.type }}
            </a-descriptions-item>
            <a-descriptions-item label="说明" :span="2">
              {{ selectedNode.description || '-' }}
            </a-descriptions-item>
          </a-descriptions>
        </div>
      </a-tab-pane>

      <!-- 实训项目 -->
      <a-tab-pane key="training" tab="实训项目">
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">
              本课程共 {{ trainings.length }} 个实训项目，关卡与用例请到实训管理页维护
            </span>
            <a-space>
              <a-button
                type="primary"
                v-access:code="['education:training:add']"
                @click="handleAddTraining"
              >
                新增实训
              </a-button>
              <a-button @click="gotoTrainingAdmin">实训管理（维护关卡）</a-button>
            </a-space>
          </div>
          <a-table
            :data-source="trainings"
            :loading="trainingLoading"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <a-table-column title="实训名称" data-index="name" />
            <a-table-column title="解锁模式" data-index="gateMode" :width="100">
              <template #default="{ text }">
                <a-tag :color="text === 1 ? 'orange' : 'green'">
                  {{ text === 1 ? '闯关制' : '自由模式' }}
                </a-tag>
              </template>
            </a-table-column>
            <a-table-column title="难度" data-index="difficulty" :width="90" align="center">
              <template #default="{ text }">
                {{ '★'.repeat(Number(text ?? 1)) }}
              </template>
            </a-table-column>
            <a-table-column title="课时" data-index="hours" :width="70" align="center" />
            <a-table-column title="状态" data-index="status" :width="90" align="center">
              <template #default="{ text }">
                <a-tag :color="text === 1 ? 'success' : 'default'">
                  {{ text === 1 ? '已发布' : '草稿' }}
                </a-tag>
              </template>
            </a-table-column>
            <a-table-column :width="200" title="操作">
              <template #default="{ record }">
                <a-space>
                  <a-button
                    size="small"
                    type="link"
                    v-access:code="['education:training:edit']"
                    @click="handleEditTraining(record)"
                  >
                    编辑
                  </a-button>
                  <a-button
                    v-if="record.status !== 1"
                    size="small"
                    type="link"
                    v-access:code="['education:training:edit']"
                    @click="handlePublishTraining(record)"
                  >
                    发布
                  </a-button>
                  <a-button
                    size="small"
                    type="link"
                    danger
                    v-access:code="['education:training:remove']"
                    @click="handleDeleteTraining(record)"
                  >
                    删除
                  </a-button>
                </a-space>
              </template>
            </a-table-column>
          </a-table>
        </div>
      </a-tab-pane>

      <!-- 学生名单 -->
      <a-tab-pane key="students" tab="学生名单">
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">
              已选课 {{ students.length }} 人
            </span>
            <a-button
              type="primary"
              v-access:code="['education:courseEnrollment:add']"
              @click="openAddStudents"
            >
              添加学生
            </a-button>
          </div>
          <a-table
            :data-source="students"
            :loading="studentLoading"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <a-table-column title="学号" data-index="studentNo" />
            <a-table-column title="姓名" data-index="name" />
            <a-table-column title="性别" data-index="gender" :width="70">
              <template #default="{ text }">
                {{ text === 1 ? '男' : text === 0 ? '女' : '-' }}
              </template>
            </a-table-column>
            <a-table-column title="班级" data-index="clazz" />
            <a-table-column title="专业" data-index="major" />
            <a-table-column :width="90" title="操作">
              <template #default="{ record }">
                <a-button
                  size="small"
                  type="link"
                  danger
                  v-access:code="['education:courseEnrollment:remove']"
                  @click="handleRemoveStudent(record)"
                >
                  移出
                </a-button>
              </template>
            </a-table-column>
          </a-table>
        </div>
      </a-tab-pane>
    </a-tabs>

    <!-- 实训新增/编辑弹窗（与实训管理页共用） -->
    <TrainingEditModal
      ref="editModalRef"
      :courses="courseOptions"
      :default-course-id="courseId"
      @saved="onTrainingSaved"
    />

    <!-- 添加学生弹窗 -->
    <a-modal
      v-model:open="addModalOpen"
      title="添加选课学生"
      :width="560"
      @ok="handleAddStudents"
    >
      <a-spin :spinning="addableLoading">
        <a-table
          :data-source="addableStudents"
          :pagination="{ pageSize: 6 }"
          row-key="id"
          size="small"
          :row-selection="{
            selectedRowKeys: selectedStudentIds,
            onChange: (keys: any) => (selectedStudentIds = keys),
          }"
        >
          <a-table-column title="学号" data-index="studentNo" />
          <a-table-column title="姓名" data-index="name" />
          <a-table-column title="班级" data-index="clazz" />
        </a-table>
      </a-spin>
    </a-modal>
  </Modal>
</template>
