import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 统一消息与学业待办 */
export namespace MessageAPI {
  export interface Notification {
    id: string;
    receiverId?: string;
    title: string;
    content?: string;
    bizType?: string;
    bizId?: string;
    isRead?: number;
    readTime?: string;
    createTime?: string;
  }

  export interface Todo {
    id?: string;
    userId?: string;
    courseId?: string;
    title: string;
    bizType?: string;
    bizId?: string;
    dueTime?: string;
    priority?: number;
    status?: number;
    finishTime?: string;
    createTime?: string;
  }

  export interface TodoSummary {
    pendingCount: number;
    dueToday: number;
    overdue: number;
  }

  export function notificationPage(params?: any) {
    return requestClient.get<PageResult<Notification>>('/education/message/notifications', {
      params,
    });
  }

  export function unreadCount() {
    return requestClient.get<number>('/education/message/notifications/unreadCount');
  }

  export function markRead(ids: string[]) {
    return requestClient.putWithMsg<void>(
      `/education/message/notifications/read/${ids.join(',')}`,
    );
  }

  export function markAllRead() {
    return requestClient.putWithMsg<void>('/education/message/notifications/readAll');
  }

  export function send(data: {
    bizId?: string;
    bizType?: string;
    content?: string;
    receiverIds: string[];
    title: string;
  }) {
    return requestClient.postWithMsg<void>('/education/message/notifications/send', data);
  }

  export function todoPage(params?: any) {
    return requestClient.get<PageResult<Todo>>('/education/message/todos', { params });
  }

  export function todoSummary() {
    return requestClient.get<TodoSummary>('/education/message/todos/summary');
  }

  export function addTodo(data: Partial<Todo>) {
    return requestClient.postWithMsg<void>('/education/message/todos', data);
  }

  export function completeTodo(id: string) {
    return requestClient.putWithMsg<void>(`/education/message/todos/complete/${id}`);
  }

  export function reopenTodo(id: string) {
    return requestClient.putWithMsg<void>(`/education/message/todos/reopen/${id}`);
  }

  export function removeTodos(ids: string[]) {
    return requestClient.deleteWithMsg<void>(
      `/education/message/todos/${ids.join(',')}`,
    );
  }
}
