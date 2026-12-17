import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 课程研讨与互助答疑 */
export namespace TopicAPI {
  export interface Topic {
    id?: string;
    courseId?: string;
    courseName?: string;
    studentId?: string;
    studentName?: string;
    title: string;
    content?: string;
    anonymous?: number;
    /** 0 开放 / 1 已采纳 / 2 已关闭 */
    status?: number;
    replyCount?: number;
    createTime?: string;
  }

  export interface Reply {
    id: string;
    topicId: string;
    replierId?: string;
    replierRole: 'ai' | 'student' | 'teacher';
    replierName?: string;
    content: string;
    isAdopted?: number;
    createTime?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Topic>>('/education/topic/list', { params });
  }

  export function getMy(params?: any) {
    return requestClient.get<PageResult<Topic>>('/education/topic/my', { params });
  }

  export function getReplies(topicId: string) {
    return requestClient.get<Reply[]>(`/education/topic/replies/${topicId}`);
  }

  export function add(data: Topic) {
    return requestClient.postWithMsg<void>('/education/topic', data);
  }

  export function reply(topicId: string, content: string) {
    return requestClient.postWithMsg<void>('/education/topic/reply', { content, topicId });
  }

  export function adopt(replyId: string) {
    return requestClient.putWithMsg<void>(`/education/topic/adopt/${replyId}`);
  }

  export function close(topicId: string) {
    return requestClient.putWithMsg<void>(`/education/topic/close/${topicId}`);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/topic/${ids.join(',')}`);
  }
}
