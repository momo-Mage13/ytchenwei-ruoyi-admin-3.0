import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 自主学习计划与阶段复盘（A4） */
export namespace StudyPlanAPI {
  export interface Plan {
    id?: string;
    courseId?: string;
    title: string;
    targetDesc?: string;
    planStart?: string;
    planEnd?: string;
    /** 0 进行中 / 1 已完成 / 2 已搁置 */
    status?: number;
    reviewCount?: number;
    createTime?: string;
  }

  export interface PlanReview {
    id: string;
    planId: string;
    periodLabel: string;
    summary?: string;
    achievement?: string;
    nextFocus?: string;
    reviewTime?: string;
  }

  export function getMy(params?: any) {
    return requestClient.get<PageResult<Plan>>('/education/study-plan/my', { params });
  }

  export function add(data: Plan) {
    return requestClient.postWithMsg<void>('/education/study-plan', data);
  }

  export function update(data: Plan) {
    return requestClient.putWithMsg<void>('/education/study-plan', data);
  }

  export function save(data: Plan) {
    return data.id ? update(data) : add(data);
  }

  export function changeStatus(id: string, status: number) {
    return requestClient.putWithMsg<void>(`/education/study-plan/status/${id}/${status}`);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/study-plan/${ids.join(',')}`);
  }

  export function getReviews(planId: string) {
    return requestClient.get<PlanReview[]>(`/education/study-plan/reviews/${planId}`);
  }

  export function addReview(data: Partial<PlanReview> & { periodLabel: string; planId: string }) {
    return requestClient.postWithMsg<void>('/education/study-plan/review', data);
  }
}
