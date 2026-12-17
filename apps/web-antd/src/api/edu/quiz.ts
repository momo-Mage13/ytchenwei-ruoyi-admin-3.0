import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 随堂测验 */
export namespace QuizAPI {
  export interface Quiz {
    id?: string;
    courseId: string;
    title: string;
    description?: string;
    status?: number;
    duration?: number;
    startTime?: string;
    endTime?: string;
    questionIds?: string[];
    questionCount?: number;
    answeredCount?: number;
    submitted?: boolean;
    myScore?: number;
    createTime?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Quiz>>('/education/quiz/list', { params });
  }

  export function getDetail(quizId: string) {
    return requestClient.get<any>(`/education/quiz/${quizId}`);
  }

  export function add(data: Quiz) {
    return requestClient.postWithMsg<void>('/education/quiz', data);
  }

  export function update(data: Quiz) {
    return requestClient.putWithMsg<void>('/education/quiz', data);
  }

  export function save(data: Quiz) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/quiz/${ids.join(',')}`);
  }

  export function publish(quizId: string) {
    return requestClient.putWithMsg<void>(`/education/quiz/publish/${quizId}`);
  }

  export function finish(quizId: string) {
    return requestClient.putWithMsg<void>(`/education/quiz/finish/${quizId}`);
  }

  export function stats(quizId: string) {
    return requestClient.get<any>(`/education/quiz/stats/${quizId}`);
  }

  export function getMy(params?: any) {
    return requestClient.get<PageResult<Quiz>>('/education/quiz/my', { params });
  }

  export function submit(data: {
    answers: Array<{ answer: string; questionId: string }>;
    quizId: string;
  }) {
    return requestClient.post<any>('/education/quiz/submit', data);
  }
}
