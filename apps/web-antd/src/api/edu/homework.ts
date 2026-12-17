import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 编程作业（教师端管理 + 学生端提交） */
export namespace HomeworkAPI {
  export interface Homework {
    id?: string;
    courseId: string;
    title: string;
    description?: string;
    startTime?: string;
    deadline?: string;
    /** 0草稿 1已发布 */
    status?: number;
    knowledgePoints?: string;
    createTime?: string;
    language?: string;
    /** 作业要求附件ID串（逗号分隔，教师上传） */
    attachmentIds?: string;
}

  export interface Submission {
    id: string;
    userId: string;
    userName?: string;
    code?: string;
    compileLog?: string;
    judgeJson?: string;
    objectiveScore?: number;
    aiScore?: number;
    aiComment?: string;
    finalScore?: number;
    teacherScore?: number;
    teacherComment?: string;
    /** 1已自动判分 2已复核 */
    status?: number;
    submitTime?: string;
    /** 提交附件ID串（逗号分隔，学生上传） */
    attachmentIds?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Homework>>('/education/homework/list', { params });
  }

  export function getDetail(id: string) {
    return requestClient.get<Homework>(`/education/homework/${id}`);
  }

  export function add(data: Homework) {
    return requestClient.postWithMsg<void>('/education/homework', data);
  }

  export function update(data: Homework) {
    return requestClient.putWithMsg<void>('/education/homework', data);
  }

  export function save(data: Homework) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/homework/${ids.join(',')}`);
  }

  export function publish(id: string) {
    return requestClient.putWithMsg<void>(`/education/homework/publish/${id}`);
  }

  /** 某作业全部学生提交（教师批阅视图） */
  export function submissions(id: string, params?: any) {
    return requestClient.get<PageResult<Submission>>(`/education/homework/${id}/submissions`, { params });
  }

  export function review(data: { submissionId: string; score: number; comment?: string }) {
    return requestClient.postWithMsg<void>('/education/homework/review', data);
  }

  // ===== 学生端 =====

  export function myList(courseId?: string) {
    return requestClient.get<any[]>('/education/homework/my/list', { params: { courseId } });
  }

  export function submit(data: {
    courseId: string;
    homeworkId: string;
    code: string;
    attachmentIds?: string;
  }) {
    return requestClient.post<any>('/education/homework/submit', {
      courseId: data.courseId,
      bizType: 2,
      bizId: data.homeworkId,
      code: data.code,
      attachmentIds: data.attachmentIds,
    });
  }

  export function mySubmissions(homeworkId: string) {
    return requestClient.get<Submission[]>(`/education/homework/my/submissions/${homeworkId}`);
  }
}
