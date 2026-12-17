import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 实训项目与关卡（教师端管理 + 学生端工作台） */
export namespace TrainingAPI {
  export interface Training {
    id?: string;
    courseId: string;
    name: string;
    /** 任务书（富文本） */
    taskBook?: string;
    /** 指导书（富文本） */
    guideBook?: string;
    /** 0自由 1闯关 */
    gateMode?: number;
    difficulty?: number;
    hours?: number;
    sortOrder?: number;
    /** 0草稿 1已发布 */
    status?: number;
    createTime?: string;
  }

  export interface Stage {
    id?: string;
    trainingId?: string;
    name: string;
    description?: string;
    guidance?: string;
    starterCode?: string;
    knowledgePoints?: string;
    passScore?: number;
    sortOrder?: number;
    language?: string;
}

  export function getList(params?: any) {
    return requestClient.get<PageResult<Training>>('/education/training/list', { params });
  }

  export function getDetail(id: string) {
    return requestClient.get<Training>(`/education/training/${id}`);
  }

  export function add(data: Training) {
    return requestClient.postWithMsg<void>('/education/training', data);
  }

  export function update(data: Training) {
    return requestClient.putWithMsg<void>('/education/training', data);
  }

  export function save(data: Training) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/training/${ids.join(',')}`);
  }

  export function publish(id: string) {
    return requestClient.putWithMsg<void>(`/education/training/publish/${id}`);
  }

  export function stages(id: string) {
    return requestClient.get<Stage[]>(`/education/training/${id}/stages`);
  }

  export function stageAdd(data: Stage) {
    return requestClient.postWithMsg<void>('/education/training/stage', data);
  }

  export function stageUpdate(data: Stage) {
    return requestClient.putWithMsg<void>('/education/training/stage', data);
  }

  export function stageSave(data: Stage) {
    return data.id ? stageUpdate(data) : stageAdd(data);
  }

  export function stageRemove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/training/stage/${ids.join(',')}`);
  }

  /** 某实训（可按stageId过滤）全部学生提交（教师复核视图） */
  export function submissions(id: string, params?: any) {
    return requestClient.get<PageResult<HomeworkSubmission>>(`/education/training/${id}/submissions`, { params });
  }

  export interface HomeworkSubmission {
    id: string;
    userId: string;
    userName?: string;
    bizId?: string;
    code?: string;
    compileLog?: string;
    judgeJson?: string;
    objectiveScore?: number;
    aiScore?: number;
    aiComment?: string;
    finalScore?: number;
    teacherScore?: number;
    teacherComment?: string;
    status?: number;
    submitTime?: string;
  }

  export function review(data: { submissionId: string; score: number; comment?: string }) {
    return requestClient.postWithMsg<void>('/education/training/review', data);
  }

  // ===== 学生端工作台 =====

  export function myList(courseId?: string) {
    return requestClient.get<any[]>('/education/training/my/list', { params: { courseId } });
  }

  export function workbench(id: string) {
    return requestClient.get<any>(`/education/training/my/${id}/workbench`);
  }

  export function run(data: { stageId: string; code: string; stdin?: string }) {
    return requestClient.post<any>('/education/training/my/run', data);
  }

  export function submit(data: { courseId: string; stageId: string; code: string }) {
    return requestClient.post<any>('/education/training/my/submit', {
      courseId: data.courseId,
      bizType: 4,
      bizId: data.stageId,
      code: data.code,
    });
  }

  export function mySubmissions(stageId: string) {
    return requestClient.get<HomeworkSubmission[]>(`/education/training/my/submissions/${stageId}`);
  }
}
