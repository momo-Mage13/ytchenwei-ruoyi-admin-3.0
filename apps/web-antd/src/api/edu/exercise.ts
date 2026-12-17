import { requestClient } from '#/api/request';

/** 题库练习（学生端） */
export namespace ExerciseAPI {
  export function practiceList(courseId?: string, knowledgePointId?: string) {
    return requestClient.get<any[]>('/education/exercise/practice/list', {
      params: { courseId, knowledgePointId },
    });
  }

  /** 单选题作答（即答即判） */
  export function answer(data: { questionId: string; answer: string }) {
    return requestClient.post<any>('/education/exercise/answer', data);
  }

  /** 编程题提交（判分管线） */
  export function submit(data: { courseId: string; questionId: string; code: string }) {
    return requestClient.post<any>('/education/exercise/submit', {
      courseId: data.courseId,
      bizType: 3,
      bizId: data.questionId,
      code: data.code,
    });
  }

  export function myRecords(params?: any) {
    return requestClient.get<any[]>('/education/exercise/my/records', { params });
  }

  export function myStats() {
    return requestClient.get<any>('/education/exercise/my/stats');
  }
}
