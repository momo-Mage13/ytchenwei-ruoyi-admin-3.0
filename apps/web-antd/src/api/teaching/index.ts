import type { PageResult } from '#/api/common';

import { commonExport } from '#/api/helper';
import { requestClient } from '#/api/request';

/**
 * 课程与学生基础数据（对应后端 /edu/course、/edu/student）
 */
export namespace TeachingAPI {
  export interface CourseForm {
    id?: string;
    title: string;
    courseCode: string;
    teacher: string;
    description?: string;
    status: string;
    students?: number;
    createTime?: string;
  }

  export interface StudentForm {
    id?: string;
    studentNo: string;
    name: string;
    gender?: string;
    age?: number;
    phone?: string;
    email?: string;
    clazz?: string;
    major?: string;
    status: string;
    createTime?: string;
  }

  // ===== 课程 =====
  // 后端字段为 courseName/courseIntro，前端统一使用 title/description

  function mapCourseIn(row: any): CourseForm {
    return {
      ...row,
      title: row.courseName ?? row.title,
      description: row.courseIntro ?? row.description,
      courseCode: row.courseCode ?? '',
    } as CourseForm;
  }

  function mapCourseOut(data: CourseForm) {
    return { ...data, courseName: data.title, courseIntro: data.description };
  }

  export async function getCourseList(params?: any) {
    const page = await requestClient.get<PageResult<any>>('/edu/course/list', { params });
    return { ...page, rows: (page.rows || []).map(mapCourseIn) };
  }

  export async function getCourseDetail(id: string) {
    const row = await requestClient.get<any>(`/edu/course/${id}`);
    return mapCourseIn(row);
  }

  export function addCourse(data: CourseForm) {
    return requestClient.postWithMsg<void>('/edu/course', mapCourseOut(data));
  }

  export function updateCourse(data: CourseForm) {
    return requestClient.putWithMsg<void>('/edu/course', mapCourseOut(data));
  }

  export function saveCourse(data: CourseForm) {
    if (data.id) {
      return updateCourse(data);
    }
    return addCourse(data);
  }

  export function deleteCourse(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/edu/course/${ids.join(',')}`);
  }

  export function courseExport(params?: any) {
    return commonExport('/edu/course/export', params ?? {});
  }

  /** AI生成课程大纲（真实DeepSeek，按课程名称+已有描述生成） */
  export function generateOutline(title: string, description?: string) {
    return requestClient.post<string>('/edu/course/generateOutline', {
      courseName: title,
      courseIntro: description,
    });
  }

  // ===== 学生 =====
  // 后端 gender 为 Integer(1男/0女)，前端统一为字符串

  function mapStudentIn(row: any): StudentForm {
    return {
      ...row,
      gender: row.gender === null || row.gender === undefined ? undefined : String(row.gender),
    } as StudentForm;
  }

  export async function getStudentList(params?: any) {
    const page = await requestClient.get<PageResult<any>>('/edu/student/list', { params });
    return { ...page, rows: (page.rows || []).map(mapStudentIn) };
  }

  export async function getStudentDetail(id: string) {
    const row = await requestClient.get<any>(`/edu/student/${id}`);
    return mapStudentIn(row);
  }

  export function addStudent(data: StudentForm) {
    return requestClient.postWithMsg<void>('/edu/student', data);
  }

  export function updateStudent(data: StudentForm) {
    return requestClient.putWithMsg<void>('/edu/student', data);
  }

  export function saveStudent(data: StudentForm) {
    if (data.id) {
      return updateStudent(data);
    }
    return addStudent(data);
  }

  export function deleteStudent(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/edu/student/${ids.join(',')}`);
  }

  export function studentExport(params?: any) {
    return commonExport('/edu/student/export', params ?? {});
  }

  /** Excel批量导入（按学号存在即更新） */
  export function importStudents(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return requestClient.post<string>('/edu/student/import', formData);
  }

  /** 下载导入模板 */
  export function importTemplate() {
    return commonExport('/edu/student/importTemplate', {});
  }
}

export type CourseForm = TeachingAPI.CourseForm;
export type StudentForm = TeachingAPI.StudentForm;
