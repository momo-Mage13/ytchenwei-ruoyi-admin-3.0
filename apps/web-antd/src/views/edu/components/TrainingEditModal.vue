<script setup lang="ts">
import { reactive, ref } from 'vue';

import { message } from 'ant-design-vue';

import { TrainingAPI } from '#/api/edu/training';

const props = defineProps<{
  courses: Array<{ label: string; value: string }>;
  /** 新增时的默认课程 */
  defaultCourseId?: string;
}>();

const emit = defineEmits<{ saved: [] }>();

const open = ref(false);
const saving = ref(false);
const docTab = ref('task');
const form = reactive<any>({});

async function openModal(training?: any) {
  docTab.value = 'task';
  if (training?.id) {
    const detail = await TrainingAPI.getDetail(training.id);
    Object.assign(form, detail);
  } else {
    Object.assign(form, {
      id: undefined,
      courseId: training?.courseId ?? props.defaultCourseId,
      name: '',
      taskBook: '',
      guideBook: '',
      gateMode: 1,
      difficulty: 2,
      hours: 4,
      sortOrder: 0,
      status: 0,
    });
  }
  open.value = true;
}

async function handleSave() {
  if (!form.name) {
    message.warning('请填写实训名称');
    return;
  }
  if (!form.courseId) {
    message.warning('请选择所属课程');
    return;
  }
  saving.value = true;
  try {
    await TrainingAPI.save({ ...form });
    message.success('保存成功');
    open.value = false;
    emit('saved');
  } finally {
    saving.value = false;
  }
}

defineExpose({ open: openModal });
</script>

<template>
  <a-modal
    v-model:open="open"
    :title="form.id ? '编辑实训' : '新增实训'"
    width="900px"
    :confirm-loading="saving"
    @ok="handleSave"
  >
    <a-form layout="vertical">
      <div class="grid grid-cols-2 gap-4">
        <a-form-item label="实训名称" required>
          <a-input v-model:value="form.name" placeholder="如：学生成绩管理系统" />
        </a-form-item>
        <a-form-item label="所属课程" required>
          <a-select
            v-model:value="form.courseId"
            :options="courses"
            placeholder="选择课程"
          />
        </a-form-item>
      </div>
      <a-form-item label="解锁模式">
        <a-radio-group v-model:value="form.gateMode">
          <a-radio :value="1">闯关制（前一关达标解锁下一关）</a-radio>
          <a-radio :value="0">自由模式</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-tabs v-model:active-key="docTab">
        <a-tab-pane key="task" tab="实训任务书">
          <Tinymce v-model="form.taskBook" :height="320" />
        </a-tab-pane>
        <a-tab-pane key="guide" tab="实训指导书">
          <Tinymce v-model="form.guideBook" :height="320" />
        </a-tab-pane>
      </a-tabs>
      <div class="mt-2 grid grid-cols-3 gap-4">
        <a-form-item label="难度(1-5)">
          <a-input-number v-model:value="form.difficulty" :min="1" :max="5" />
        </a-form-item>
        <a-form-item label="课时">
          <a-input-number v-model:value="form.hours" :min="1" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model:value="form.sortOrder" :min="0" />
        </a-form-item>
      </div>
    </a-form>
  </a-modal>
</template>
