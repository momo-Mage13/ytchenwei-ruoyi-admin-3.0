import type {
  DeptTree,
  ResetPwdParam,
  Homework,
  HomeworkImportParam,
  HomeworkInfoResponse,
} from './model';

import type { ID, IDS, PageQuery, PageResult } from '#/api/common';

import { commonExport, ContentTypeEnum } from '#/api/helper';
import { requestClient } from '#/api/request';

enum Api {
  deptTree = '/system/homework/deptTree',
  listDeptHomeworks = '/system/homework/list/dept',
  root = '/system/homework',
  homeworkAuthRole = '/system/homework/authRole',
  homeworkExport = '/system/homework/export',
  homeworkImport = '/system/homework/importData',
  homeworkImportTemplate = '/system/homework/importTemplate',
  homeworkList = '/system/homework/list',
  homeworkResetPassword = '/system/homework/resetPwd',
  homeworkStatusChange = '/system/homework/changeStatus',
}

/**
 *  获取用户列表
 * @param params
 * @returns Homework
 */
export function homeworkList(params?: PageQuery) {
  return requestClient.get<PageResult<Homework>>(Api.homeworkList, { params });
}

/**
 * 导出excel
 * @param data data
 * @returns blob
 */
export function homeworkExport(data: Partial<Homework>) {
  return commonExport(Api.homeworkExport, data);
}

/**
 * 从excel导入用户
 * @param data
 * @returns void
 */
export function homeworkImportData(data: HomeworkImportParam) {
  return requestClient.post<{ code: number; msg: string }>(
    Api.homeworkImport,
    data,
    {
      headers: {
        'Content-Type': ContentTypeEnum.FORM_DATA,
      },
      isTransformResponse: false,
    },
  );
}

/**
 * 下载用户导入模板
 * @returns blob
 */
export function downloadImportTemplate() {
  return requestClient.post<Blob>(
    Api.homeworkImportTemplate,
    {},
    {
      isTransformResponse: false,
      responseType: 'blob',
    },
  );
}

/**
 * 可以不传ID  返回部门和角色options 需要获得原始数据
 * 不传ID时一定要带最后的/
 * @param homeworkId 用户ID
 * @returns 用户信息
 */
export function findHomeworkInfo(homeworkId?: ID) {
  const url = homeworkId ? `${Api.root}/${homeworkId}` : `${Api.root}/`;
  return requestClient.get<HomeworkInfoResponse>(url);
}

/**
 * 新增用户
 * @param data data
 * @returns void
 */
export function homeworkAdd(data: Partial<Homework>) {
  return requestClient.postWithMsg<void>(Api.root, data);
}

/**
 * 更新用户
 * @param data data
 * @returns void
 */
export function homeworkUpdate(data: Partial<Homework>) {
  return requestClient.putWithMsg<void>(Api.root, data);
}

/**
 * 更新用户状态
 * @param data data
 * @returns void
 */
export function homeworkStatusChange(data: Partial<Homework>) {
  return requestClient.putWithMsg<void>(Api.homeworkStatusChange, data);
}

/**
 * 删除用户
 * @param homeworkIds 用户ID数组
 * @returns void
 */
export function homeworkRemove(homeworkIds: IDS) {
  return requestClient.deleteWithMsg<void>(`${Api.root}/${homeworkIds}`);
}

/**
 * 重置用户密码 需要加密
 * @param data
 * @returns void
 */
export function homeworkResetPassword(data: ResetPwdParam) {
  return requestClient.putWithMsg<void>(Api.homeworkResetPassword, data, {
    encrypt: true,
  });
}

/**
 * 这个方法未调用过
 * @param homeworkId
 * @returns void
 */
export function getHomeworkAuthRole(homeworkId: ID) {
  return requestClient.get(`${Api.homeworkAuthRole}/${homeworkId}`);
}

/**
 * 这个方法未调用过
 * @param homeworkId
 * @returns void
 */
export function homeworkAuthRoleUpdate(homeworkId: ID, roleIds: number[]) {
  return requestClient.putWithMsg(Api.homeworkAuthRole, {
    roleIds,
    homeworkId,
  });
}

/**
 * 获取部门树
 * @returns 部门树数组
 */
export function getDeptTree() {
  return requestClient.get<DeptTree[]>(Api.deptTree);
}

/**
 * 获取部门下的所有用户信息
 */
export function listHomeworkByDeptId(deptId: ID) {
  return requestClient.get<Homework[]>(`${Api.listDeptHomeworks}/${deptId}`);
}
