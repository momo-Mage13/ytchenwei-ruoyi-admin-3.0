import type { PageResult } from '#/api/common';

import { requestClient } from '#/api/request';

/** 题库（单选/编程题） */
export namespace QuestionAPI {
  export interface Question {
    id?: string;
    courseId: string;
    /** 1单选 2编程 */
    type: number;
    title: string;
    /** 单选选项JSON：[{label:'A',text:'...'}] */
    optionsJson?: string;
    /** 编程语言（c/cpp/java/python，默认c） */
    language?: string;
    /** 单选答案 */
    answer?: string;
    analysis?: string;
    starterCode?: string;
    knowledgePoints?: string;
    difficulty?: number;
    status?: number;
  }

  export function getList(params?: any) {
    return requestClient.get<PageResult<Question>>('/education/question/list', { params });
  }

  export function getDetail(id: string) {
    return requestClient.get<Question>(`/education/question/${id}`);
  }

  export function add(data: Question) {
    return requestClient.postWithMsg<void>('/education/question', data);
  }

  export function update(data: Question) {
    return requestClient.putWithMsg<void>('/education/question', data);
  }

  export function save(data: Question) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/question/${ids.join(',')}`);
  }
}
