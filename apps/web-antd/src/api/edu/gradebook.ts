import { commonExport } from '#/api/helper';
import { requestClient } from '#/api/request';

/** 期末成绩册 */
export namespace GradebookAPI {
  export interface GradeConfig {
    courseId: string;
    homeworkWeight: number;
    trainingWeight: number;
    practiceWeight: number;
  }

  export function view(courseId: string) {
    return requestClient.get<any>('/education/gradebook/view', { params: { courseId } });
  }

  export function trainingView(courseId: string) {
    return requestClient.get<any>('/education/gradebook/trainingView', { params: { courseId } });
  }

  export function getConfig(courseId: string) {
    return requestClient.get<GradeConfig>('/education/gradebook/config', { params: { courseId } });
  }

  export function saveConfig(data: GradeConfig) {
    return requestClient.putWithMsg<void>('/education/gradebook/config', data);
  }

  export function exportExcel(courseId: string) {
    return commonExport('/education/gradebook/export', { courseId });
  }
}
