<script setup lang="ts">
import type { Homework } from '#/api/education/homework/model';

import { useVbenModal } from '@vben/common-ui';

import { findHomeworkInfo } from '#/api/education/homework';
import { Description, useDescription } from '#/components/description';

import { descSchema } from './info';

const [BasicModal, modalApi] = useVbenModal({
  onOpenChange: handleOpenChange,
});

const [registerDescription, { setDescProps }] = useDescription({
  column: 1,
  labelStyle: {
    minWidth: '150px',
    width: '150px',
  },
  schema: descSchema,
});

async function handleOpenChange(open: boolean) {
  if (!open) {
    return null;
  }
  modalApi.modalLoading(true);

  const { homeworkId } = modalApi.getData() as { homeworkId: number | string };
  const response = await findHomeworkInfo(homeworkId);
  // 外部的roleIds postIds才是真正对应的  新增时为空
  // posts有为Null的情况 需要给默认值
  const {
    postIds = [],
    posts = [],
    roleIds = [],
    roles = [],
    homework,
  } = response;

  const postNames = posts
    .filter((item) => postIds.includes(item.postId))
    .map((item) => item.postName);

  const roleNames = roles
    .filter((item) => roleIds.includes(item.roleId))
    .map((item) => item.roleName);

  interface HomeworkWithNames extends Homework {
    postNames: string[];
    roleNames: string[];
  }
  (homework as HomeworkWithNames).postNames = postNames;
  (homework as HomeworkWithNames).roleNames = roleNames;

  // 赋值
  setDescProps({ data: homework });

  modalApi.modalLoading(false);
}
</script>

<template>
  <BasicModal :footer="false" :fullscreen-button="false" title="用户信息">
    <Description @register="registerDescription" />
  </BasicModal>
</template>
