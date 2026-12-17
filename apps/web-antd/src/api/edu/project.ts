import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 课程项目：团队 / 成果 / 同伴评审 */
export namespace ProjectAPI {
  export interface Project {
    id?: string;
    courseId: string;
    courseName?: string;
    name: string;
    description?: string;
    requirement?: string;
    startTime?: string;
    deadline?: string;
    /** 0 招募 / 1 进行中 / 2 已结项 */
    status?: number;
    memberCount?: number;
    deliverableCount?: number;
    joined?: boolean;
    myRole?: string;
  }

  export interface Member {
    id: string;
    studentId: string;
    studentName: string;
    role: string;
    contributionDesc?: string;
    joinTime?: string;
  }

  export interface Deliverable {
    id: string;
    projectId: string;
    projectName?: string;
    studentId: string;
    studentName?: string;
    title: string;
    deliverableType: string;
    attachmentId?: string;
    description?: string;
    visibility?: number;
    avgScore?: number;
    createTime?: string;
  }

  export interface PeerReview {
    id: string;
    projectId: string;
    projectName?: string;
    reviewerId: string;
    reviewerName?: string;
    revieweeId: string;
    revieweeName?: string;
    deliverableId?: string;
    deliverableTitle?: string;
    overallScore?: number;
    comment?: string;
    status?: number;
    items?: Array<{ comment?: string; criterion: string; score?: number }>;
    createTime?: string;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Project>>('/education/project/list', { params });
  }

  export function getDetail(id: string) {
    return requestClient.get<any>(`/education/project/${id}`);
  }

  export function add(data: Project) {
    return requestClient.postWithMsg<void>('/education/project', data);
  }

  export function update(data: Project) {
    return requestClient.putWithMsg<void>('/education/project', data);
  }

  export function save(data: Project) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/project/${ids.join(',')}`);
  }

  export function join(id: string) {
    return requestClient.putWithMsg<void>(`/education/project/join/${id}`);
  }

  export function leave(id: string) {
    return requestClient.putWithMsg<void>(`/education/project/leave/${id}`);
  }

  export function updateContribution(id: string, contributionDesc: string) {
    return requestClient.putWithMsg<void>(`/education/project/contribution/${id}`, { contributionDesc });
  }

  export function getMembers(id: string) {
    return requestClient.get<Member[]>(`/education/project/${id}/members`);
  }

  export function addDeliverable(data: Partial<Deliverable>) {
    return requestClient.postWithMsg<void>('/education/project/deliverable', data);
  }

  export function getDeliverables(params?: any) {
    return requestClient.get<PageResult<Deliverable>>('/education/project/deliverables', { params });
  }

  export function submitReview(data: Partial<PeerReview>) {
    return requestClient.postWithMsg<void>('/education/project/review', data);
  }

  export function getReviews(params?: any) {
    return requestClient.get<PageResult<PeerReview>>('/education/project/reviews', { params });
  }

  export function getOverview() {
    return requestClient.get<Array<Record<string, any>>>('/education/project/overview');
  }
}
