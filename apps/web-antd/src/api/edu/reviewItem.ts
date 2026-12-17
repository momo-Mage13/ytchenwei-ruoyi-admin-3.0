import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 学习复盘记录 */
export namespace ReviewItemAPI {
  export interface ReviewItem {
    id?: string;
    studentId?: string;
    courseId: string;
    sourceType: string;
    sourceId: string;
    knowledgePointId?: string;
    wrongAnswer?: string;
    correctAnswer?: string;
    analysis?: string;
    status?: number;
    masteredTime?: string;
    createTime?: string;
  }

  export interface ReviewStats {
    total: number;
    mastered: number;
    pending: number;
    masteryRate: number;
    bySource: Record<string, number>;
    weakPoints: Array<{
      knowledgePointId: string;
      knowledgePointName: string;
      total: number;
      mastered: number;
      pending: number;
    }>;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<ReviewItem>>('/education/reviewItem/list', { params });
  }

  export function getMyStats() {
    return requestClient.get<ReviewStats>('/education/reviewItem/stats/mine');
  }

  export function getDetail(id: string) {
    return requestClient.get<ReviewItem>(`/education/reviewItem/${id}`);
  }

  export function add(data: ReviewItem) {
    return requestClient.postWithMsg<void>('/education/reviewItem', data);
  }

  export function update(data: ReviewItem) {
    return requestClient.putWithMsg<void>('/education/reviewItem', data);
  }

  /** 标记已掌握 */
  export function master(id: string) {
    return requestClient.putWithMsg<void>(`/education/reviewItem/master/${id}`);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/reviewItem/${ids.join(',')}`);
  }
}
