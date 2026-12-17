import { requestClient } from '#/api/request';

/** AI代码诊断 */
export namespace DiagnosisAPI {
  export function submit(data: {
    code: string;
    courseId?: string;
    language?: string;
  }) {
    return requestClient.post<any>('/education/diagnosis/submit', data);
  }

  /** 我的诊断历史（TableDataInfo分页） */
  export function myList(params?: any) {
    return requestClient.get<any>('/education/diagnosis/my/list', { params });
  }

  export function myDetail(id: string) {
    return requestClient.get<any>(`/education/diagnosis/my/${id}`);
  }
}
