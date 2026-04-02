<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  Button,
  Drawer,
  Form,
  FormItem,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Table,
  Upload,
  message,
} from 'ant-design-vue';

import {
  teachingKnowledgeDelete,
  teachingKnowledgeDetail,
  teachingKnowledgeFileDelete,
  teachingKnowledgeFragmentList,
  teachingKnowledgeList,
  teachingKnowledgeSave,
  teachingKnowledgeEdit,
} from '#/api/teaching/knowledge-base';
import { modelList } from '#/api/operator/model';

import { useAppConfig } from '@vben/hooks';
import { useAccessStore } from '@vben/stores';

const { apiURL, clientId } = useAppConfig(import.meta.env, import.meta.env.PROD);
const accessStore = useAccessStore();

const uploadUrl = `${apiURL}/teaching/knowledge/attach/upload`;
const headers = {
  Authorization: `Bearer ${accessStore.accessToken}`,
  clientId,
};

const rows = ref<any[]>([]);
const currentKid = ref('');
const formRef = ref();
const drawerVisible = ref(false);
const fileVisible = ref(false);
const fragmentVisible = ref(false);
const fileRows = ref<any[]>([]);
const fragmentRows = ref<any[]>([]);
const embeddingModelOptions = ref<any[]>([]);
const editing = ref(false);

const formData = ref({
  id: undefined,
  kid: '',
  share: 0,
  kname: '',
  knowledgeSeparator: '',
  retrieveLimit: 5,
  textBlockSize: 300,
  overlapChar: 30,
  vectorModelName: 'weaviate',
  questionSeparator: '',
  embeddingModelName: '',
  embeddingModelId: '',
  description: '',
});

const columns = [
  { title: '编号', dataIndex: 'kid', key: 'kid' },
  { title: '知识名称', dataIndex: 'kname', key: 'kname' },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '操作', key: 'action' },
];

const fileColumns = [
  { title: '文档编号', dataIndex: 'docId', key: 'docId' },
  { title: '文档名称', dataIndex: 'docName', key: 'docName' },
  { title: '文档类型', dataIndex: 'docType', key: 'docType' },
  { title: '操作', key: 'action' },
];

const fragmentColumns = [
  { title: '片段编号', dataIndex: 'fid', key: 'fid' },
  { title: '片段内容', dataIndex: 'content', key: 'content' },
];

onMounted(async () => {
  await Promise.all([loadList(), loadEmbeddingModelList()]);
});

async function loadList() {
  const res = await teachingKnowledgeList();
  rows.value = res.rows || [];
}

async function loadEmbeddingModelList() {
  const res = await modelList({ category: 'vector' });
  embeddingModelOptions.value = (res.rows || []).map((item: any) => ({
    label: item.modelName,
    value: item.id,
  }));
}

function handleAdd() {
  editing.value = false;
  formData.value = {
    id: undefined,
    kid: '',
    share: 0,
    kname: '',
    knowledgeSeparator: '',
    retrieveLimit: 5,
    textBlockSize: 300,
    overlapChar: 30,
    vectorModelName: 'weaviate',
    questionSeparator: '',
    embeddingModelName: '',
    embeddingModelId: '',
    description: '',
  };
  drawerVisible.value = true;
}

async function handleSave() {
  await formRef.value.validate();
  const selected = embeddingModelOptions.value.find(
    (item: any) => item.value === formData.value.embeddingModelId,
  );
  formData.value.embeddingModelName = selected?.label || '';
  if (editing.value) {
    await teachingKnowledgeEdit(formData.value);
  } else {
    await teachingKnowledgeSave(formData.value);
  }
  message.success('保存成功');
  drawerVisible.value = false;
  editing.value = false;
  await loadList();
}

async function handleDelete(record: any) {
  await teachingKnowledgeDelete(record.kid);
  message.success('删除成功');
  await loadList();
}

async function handleAttachment(record: any) {
  currentKid.value = record.id;
  await loadAttachment(currentKid.value);
  fileVisible.value = true;
}

async function loadAttachment(kid: string) {
  const res = await teachingKnowledgeDetail(kid);
  fileRows.value = res.rows || [];
}

async function handleDeleteFile(record: any) {
  await teachingKnowledgeFileDelete(record.docId);
  message.success('删除成功');
  await loadAttachment(currentKid.value);
}

async function handleFragment(record: any) {
  const res = await teachingKnowledgeFragmentList(record.docId);
  fragmentRows.value = res.rows || [];
  fragmentVisible.value = true;
}

function handleUploadChange(info: any) {
  const file = info.file;
  if (file?.status === 'done') {
    const code = file?.response?.code;
    if (code === 200) {
      message.success('上传成功并已自动入库');
      loadAttachment(currentKid.value);
    } else {
      message.error(file?.response?.msg || '上传失败');
    }
  }
  if (file?.status === 'error') {
    message.error('上传失败');
  }
}

function handleEdit(record: any) {
  editing.value = true;
  formData.value = {
    id: record.id,
    kid: record.kid,
    share: record.share ?? 0,
    kname: record.kname ?? '',
    knowledgeSeparator: record.knowledgeSeparator ?? '',
    retrieveLimit: record.retrieveLimit ?? 5,
    textBlockSize: record.textBlockSize ?? 300,
    overlapChar: record.overlapChar ?? 30,
    vectorModelName: record.vectorModelName ?? 'weaviate',
    questionSeparator: record.questionSeparator ?? '',
    embeddingModelName: record.embeddingModelName ?? '',
    embeddingModelId: record.embeddingModelId ?? '',
    description: record.description ?? '',
  };
  drawerVisible.value = true;
}
</script>

<template>
  <div>
    <Space direction="vertical" style="width: 100%" :size="16">
      <Button type="primary" @click="handleAdd">新增知识库</Button>

      <Table :columns="columns" :data-source="rows" row-key="id">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <Space>
              <Button @click="handleEdit(record)">编辑</Button>
              <Button type="primary" @click="handleAttachment(record)">文档</Button>
              <Popconfirm title="确认删除该知识库吗？" @confirm="handleDelete(record)">
                <Button danger>删除</Button>
              </Popconfirm>
            </Space>
          </template>
        </template>
      </Table>
    </Space>

    <Drawer
      v-model:open="drawerVisible"
      :title="editing ? '编辑知识库' : '知识库配置'"
      width="520"
      @ok="handleSave"
    >
      <Form ref="formRef" :model="formData" layout="vertical">
        <FormItem label="知识库名称" name="kname" :rules="[{ required: true, message: '请输入名称' }]">
          <Input v-model:value="formData.kname" />
        </FormItem>
        <FormItem label="向量模型" name="embeddingModelId" :rules="[{ required: true, message: '请选择向量模型' }]">
          <Select v-model:value="formData.embeddingModelId" :options="embeddingModelOptions" />
        </FormItem>
        <FormItem label="检索条数">
          <InputNumber v-model:value="formData.retrieveLimit" :min="1" :max="20" style="width: 100%" />
        </FormItem>
        <FormItem label="文本块大小">
          <InputNumber v-model:value="formData.textBlockSize" :min="100" :max="2000" style="width: 100%" />
        </FormItem>
        <FormItem label="重叠字符数">
          <InputNumber v-model:value="formData.overlapChar" :min="0" :max="200" style="width: 100%" />
        </FormItem>
        <FormItem label="描述">
          <Input v-model:value="formData.description" />
        </FormItem>
      </Form>
      <template #footer>
        <Space>
          <Button @click="drawerVisible = false">取消</Button>
          <Button type="primary" @click="handleSave">保存</Button>
        </Space>
      </template>
    </Drawer>

    <Drawer v-model:open="fileVisible" title="文档管理" width="860">
      <Space direction="vertical" style="width: 100%" :size="16">
        <Upload
          :action="uploadUrl"
          :headers="headers"
          :data="{ kid: currentKid }"
          :show-upload-list="false"
          @change="handleUploadChange"
        >
          <Button type="primary">上传文档</Button>
        </Upload>

        <Table :columns="fileColumns" :data-source="fileRows" row-key="docId">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <Space>
                <Button type="link" @click="handleFragment(record)">片段</Button>
                <Popconfirm title="确认删除该文档吗？" @confirm="handleDeleteFile(record)">
                  <Button type="link" danger>删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
      </Space>
    </Drawer>

    <Drawer v-model:open="fragmentVisible" title="知识片段" width="860">
      <Table :columns="fragmentColumns" :data-source="fragmentRows" row-key="fid" />
    </Drawer>
  </div>
</template>

