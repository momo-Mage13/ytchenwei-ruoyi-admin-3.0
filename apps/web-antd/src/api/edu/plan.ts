import { requestClient } from '#/api/request';

/** 学习计划 */
export namespace PlanAPI {
  export function myPlans() {
    return requestClient.get<any[]>('/education/learningPath/my');
  }

  export function generate(courseId: string, days?: number) {
    return requestClient.post<any>('/education/learningPath/generate', { courseId, days });
  }

  export function checkStep(stepId: string) {
    return requestClient.putWithMsg<void>(`/education/learningPath/step/${stepId}/check`);
  }

  export function deletePlan(id: string) {
    return requestClient.deleteWithMsg<void>(`/education/learningPath/my/${id}`);
  }
}
