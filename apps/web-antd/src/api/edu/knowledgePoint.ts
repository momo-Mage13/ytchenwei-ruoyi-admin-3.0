import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 知识点字典 */
export namespace KnowledgePointAPI {
  export interface KnowledgePoint {
    id?: string;
    courseId: string;
    name: string;
    category?: string;
    sortOrder?: number;
    status?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<KnowledgePoint>>('/education/knowledgePoint/list', { params });
  }

  /** 全量（含学生端练习筛选用） */
  export function getAll(courseId: string) {
    return requestClient.get<KnowledgePoint[]>('/education/knowledgePoint/all', { params: { courseId } });
  }

  export function getDetail(id: string) {
    return requestClient.get<KnowledgePoint>(`/education/knowledgePoint/${id}`);
  }

  export function add(data: KnowledgePoint) {
    return requestClient.postWithMsg<void>('/education/knowledgePoint', data);
  }

  export function update(data: KnowledgePoint) {
    return requestClient.putWithMsg<void>('/education/knowledgePoint', data);
  }

  export function save(data: KnowledgePoint) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/knowledgePoint/${ids.join(',')}`);
  }
}
