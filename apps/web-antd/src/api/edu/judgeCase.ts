import { requestClient } from '#/api/request';

/** 统一测试用例（作业/练习/实训关卡共用） */
export namespace JudgeCaseAPI {
  export const BIZ_HOMEWORK = 2;
  export const BIZ_EXERCISE = 3;
  export const BIZ_TRAINING = 4;

  export interface JudgeCase {
    id?: string;
    bizType: number;
    bizId: string;
    name: string;
    inputText?: string;
    expectedOutput: string;
    scoreWeight?: number;
    sortOrder?: number;
  }

  export function getList(bizType: number, bizId: string) {
    return requestClient.get<JudgeCase[]>('/education/judgeCase/list', {
      params: { bizType, bizId },
    });
  }

  export function add(data: JudgeCase) {
    return requestClient.postWithMsg<void>('/education/judgeCase', data);
  }

  export function update(data: JudgeCase) {
    return requestClient.putWithMsg<void>('/education/judgeCase', data);
  }

  export function save(data: JudgeCase) {
    return data.id ? update(data) : add(data);
  }

  export function remove(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/education/judgeCase/${ids.join(',')}`);
  }
}
