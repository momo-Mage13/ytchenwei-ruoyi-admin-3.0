import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 组卷与任务编排 */
export namespace PaperAPI {
  export interface Paper {
    id?: string;
    courseId: string;
    courseName?: string;
    title: string;
    paperType?: 'exam' | 'task';
    knowledgeScope?: string;
    difficulty?: number;
    status?: number;
    deadline?: string;
    totalScore?: number;
    questionCount?: number;
    questionIds?: string[];
    scores?: number[];
    createTime?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Paper>>('/education/paper/list', { params });
  }

  export function getMy(params?: any) {
    return requestClient.get<PageResult<Paper>>('/education/paper/my', { params });
  }

  export function getDetail(paperId: string) {
    return requestClient.get<any>(`/education/paper/${paperId}`);
  }

  export function add(data: Paper) {
    return requestClient.postWithMsg<void>('/education/paper', data);
  }

  export function update(data: Paper) {
    return requestClient.putWithMsg<void>('/education/paper', data);
  }

  export function save(data: Paper) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/paper/${ids.join(',')}`);
  }

  export function publish(paperId: string) {
    return requestClient.putWithMsg<void>(`/education/paper/publish/${paperId}`);
  }
}
