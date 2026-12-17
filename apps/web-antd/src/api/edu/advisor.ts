import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 导师学业关注与督导总览 */
export namespace AdvisorAPI {
  export interface Risk {
    id: string;
    studentId: string;
    studentName?: string;
    courseId?: string;
    courseName?: string;
    /** late / decline / absent / fail */
    riskType: string;
    level: number;
    detail?: string;
    /** 0 关注 / 1 已约谈 / 2 已解除 */
    status: number;
    detectedTime?: string;
  }

  export function getMyStudents() {
    return requestClient.get<Array<Record<string, any>>>('/education/advisor/students');
  }

  export function assign(studentIds: string[], relationType?: string) {
    return requestClient.postWithMsg<void>(`/education/advisor/assign${relationType ? `?relationType=${relationType}` : ''}`, studentIds);
  }

  export function unassign(studentId: string) {
    return requestClient.putWithMsg<void>(`/education/advisor/unassign/${studentId}`);
  }

  export function getStudentDetail(studentId: string) {
    return requestClient.get<Record<string, any>>(`/education/advisor/students/${studentId}`);
  }

  export function getOverview() {
    return requestClient.get<Array<Record<string, any>>>('/education/advisor/overview');
  }

  export function detectRisks() {
    return requestClient.post<number>('/education/advisor/risks/detect');
  }

  export function getRisks(params?: any) {
    return requestClient.get<PageResult<Risk>>('/education/advisor/risks', { params });
  }

  export function handleRisk(id: string, status: number) {
    return requestClient.putWithMsg<void>(`/education/advisor/risks/${id}/${status}`);
  }
}
