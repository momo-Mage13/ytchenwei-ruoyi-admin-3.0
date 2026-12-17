import { requestClient } from '#/api/request';

/** 学情分析（教师班级视图 + 学生成长档案） */
export namespace AnalyticsAPI {
  export function classOverview(courseId: string) {
    return requestClient.get<any>('/education/analytics/classOverview', { params: { courseId } });
  }

  export function knowledgeMastery(courseId: string) {
    return requestClient.get<any[]>('/education/analytics/knowledgeMastery', { params: { courseId } });
  }

  export function activityProgress(courseId: string) {
    return requestClient.get<any>('/education/analytics/activityProgress', { params: { courseId } });
  }

  export function trend(courseId: string, days?: number) {
    return requestClient.get<any[]>('/education/analytics/trend', { params: { courseId, days } });
  }

  export function studentDetail(courseId: string, userId: string) {
    return requestClient.get<any>(`/education/analytics/student/${userId}`, { params: { courseId } });
  }

  /** 学生成长档案（本人） */
  export function myProfile() {
    return requestClient.get<any>('/education/analytics/my');
  }

  /** 本人知识点掌握度 */
  export function myKnowledgeMastery(courseId: string) {
    return requestClient.get<any[]>('/education/analytics/myKnowledgeMastery', { params: { courseId } });
  }

  /** 教学质量看板（教师端，单课程） */
  export function courseQuality(courseId: string) {
    return requestClient.get<any>('/education/analytics/courseQuality', { params: { courseId } });
  }

  /** 学生学业档案（教师端，跨课程聚合） */
  export function studentArchive(userId: string) {
    return requestClient.get<any>(`/education/analytics/archive/${userId}`);
  }

  /** 我的课程掌握度与能力档案（学生端） */
  export function masteryProfile() {
    return requestClient.get<any>('/education/analytics/masteryProfile');
  }
}
