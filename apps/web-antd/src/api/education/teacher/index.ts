import type {
  DeptTree,
  ResetPwdParam,
  Teacher,
  TeacherImportParam,
  TeacherInfoResponse,
} from './model';

import type { ID, IDS, PageQuery, PageResult } from '#/api/common';

import { commonExport, ContentTypeEnum } from '#/api/helper';
import { requestClient } from '#/api/request';

enum Api {
  deptTree = '/system/teacher/deptTree',
  listDeptTeachers = '/system/teacher/list/dept',
  root = '/system/teacher',
  teacherAuthRole = '/system/teacher/authRole',
  teacherExport = '/system/teacher/export',
  teacherImport = '/system/teacher/importData',
  teacherImportTemplate = '/system/teacher/importTemplate',
  teacherList = '/system/teacher/list',
  teacherResetPassword = '/system/teacher/resetPwd',
  teacherStatusChange = '/system/teacher/changeStatus',
}

/**
 *  获取用户列表
 * @param params
 * @returns Teacher
 */
export function teacherList(params?: PageQuery) {
  return requestClient.get<PageResult<Teacher>>(Api.teacherList, { params });
}

/**
 * 导出excel
 * @param data data
 * @returns blob
 */
export function teacherExport(data: Partial<Teacher>) {
  return commonExport(Api.teacherExport, data);
}

/**
 * 从excel导入用户
 * @param data
 * @returns void
 */
export function teacherImportData(data: TeacherImportParam) {
  return requestClient.post<{ code: number; msg: string }>(
    Api.teacherImport,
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
    Api.teacherImportTemplate,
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
 * @param teacherId 用户ID
 * @returns 用户信息
 */
export function findTeacherInfo(teacherId?: ID) {
  const url = teacherId ? `${Api.root}/${teacherId}` : `${Api.root}/`;
  return requestClient.get<TeacherInfoResponse>(url);
}

/**
 * 新增用户
 * @param data data
 * @returns void
 */
export function teacherAdd(data: Partial<Teacher>) {
  return requestClient.postWithMsg<void>(Api.root, data);
}

/**
 * 更新用户
 * @param data data
 * @returns void
 */
export function teacherUpdate(data: Partial<Teacher>) {
  return requestClient.putWithMsg<void>(Api.root, data);
}

/**
 * 更新用户状态
 * @param data data
 * @returns void
 */
export function teacherStatusChange(data: Partial<Teacher>) {
  return requestClient.putWithMsg<void>(Api.teacherStatusChange, data);
}

/**
 * 删除用户
 * @param teacherIds 用户ID数组
 * @returns void
 */
export function teacherRemove(teacherIds: IDS) {
  return requestClient.deleteWithMsg<void>(`${Api.root}/${teacherIds}`);
}

/**
 * 重置用户密码 需要加密
 * @param data
 * @returns void
 */
export function teacherResetPassword(data: ResetPwdParam) {
  return requestClient.putWithMsg<void>(Api.teacherResetPassword, data, {
    encrypt: true,
  });
}

/**
 * 这个方法未调用过
 * @param teacherId
 * @returns void
 */
export function getTeacherAuthRole(teacherId: ID) {
  return requestClient.get(`${Api.teacherAuthRole}/${teacherId}`);
}

/**
 * 这个方法未调用过
 * @param teacherId
 * @returns void
 */
export function teacherAuthRoleUpdate(teacherId: ID, roleIds: number[]) {
  return requestClient.putWithMsg(Api.teacherAuthRole, { roleIds, teacherId });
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
export function listTeacherByDeptId(deptId: ID) {
  return requestClient.get<Teacher[]>(`${Api.listDeptTeachers}/${deptId}`);
}
