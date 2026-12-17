import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** AI 学术辅助（F1/F2/F3） */
export namespace EduAiAPI {
  export interface SuggestionRecord {
    id: string;
    type: string;
    question?: string;
    answer: string;
    createTime?: string;
  }

  export function socratic(message: string, history: Array<{ content: string; role: string }>, courseId?: string) {
    return requestClient.post<{ answer: string }>('/education/ai/socratic', { courseId, history, message });
  }

  export function explain(data: {
    correctAnswer?: string;
    myAnswer?: string;
    question?: string;
    reviewItemId?: string;
  }) {
    return requestClient.post<Record<string, any>>('/education/ai/explain', data);
  }

  export function suggest(courseId?: string) {
    return requestClient.get<Record<string, any>>('/education/ai/suggest', { params: { courseId } });
  }

  export function records(params?: any) {
    return requestClient.get<PageResult<SuggestionRecord>>('/education/ai/records', { params });
  }
}
