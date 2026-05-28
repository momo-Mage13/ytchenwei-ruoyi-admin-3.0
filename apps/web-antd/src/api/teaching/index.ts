import type { PageResult } from '#/api/common';

import { commonExport } from '#/api/helper';
import { requestClient } from '#/api/request';

export namespace TeachingAPI {
  /**
   * 课程表单类型
   */
  export interface CourseForm {
    id?: string;
    title: string;
    teacher: string;
    description?: string;
    status: string;
    students?: number;
    createTime?: string;
  }

  /**
   * 学生表单类型
   */
  export interface StudentForm {
    id?: string;
    studentNo: string;
    name: string;
    gender: string;
    age?: number;
    phone?: string;
    email?: string;
    status: string;
    createTime?: string;
  }

  /**
   * AI 助教对话
   */
  export function chatWithAssistant(data: {
    message: string;
    courseId?: string;
  }) {
    return requestClient.post<{
      reply: string;
      suggestions: string[];
    }>('/teaching/assistant/chat', data);
  }

  /**
   * 获取课程列表
   */
  export function getCourseList(params?: any) {
    return requestClient.get<PageResult<CourseForm>>('/teaching/course/list', { params });
  }

  /**
   * 获取课程详情
   */
  export function getCourseDetail(id: string) {
    return requestClient.get<CourseForm>(`/teaching/course/${id}`);
  }

  /**
   * 新增课程
   */
  export function addCourse(data: CourseForm) {
    return requestClient.postWithMsg<void>('/teaching/course', data);
  }

  /**
   * 更新课程
   */
  export function updateCourse(data: CourseForm) {
    return requestClient.putWithMsg<void>('/teaching/course', data);
  }

  /**
   * 创建/更新课程
   */
  export function saveCourse(data: CourseForm) {
    if (data.id) {
      return updateCourse(data);
    }
    return addCourse(data);
  }

  /**
   * 删除课程
   */
  export function deleteCourse(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/teaching/course/${ids.join(',')}`);
  }

  /**
   * 导出课程列表
   */
  export function courseExport(params?: any) {
    return commonExport('/teaching/course/export', params ?? {});
  }

  /**
   * 获取学习统计数据
   */
  export function getLearningStats(params: any) {
    return requestClient.get('/teaching/stats/learning', { params });
  }

  /**
   * AI 生成课程内容
   */
  export function generateCourseContent(prompt: string) {
    return requestClient.post<{
      title: string;
      content: string;
      outline: string[];
    }>('/teaching/ai/generate-content', { prompt });
  }

  /**
   * AI 批改作业
   */
  export function gradeAssignment(data: {
    assignmentId: string;
    studentAnswer: string;
  }) {
    return requestClient.post<{
      score: number;
      feedback: string;
      suggestions: string[];
    }>('/teaching/ai/grade-assignment', data);
  }

  /**
   * 获取学生列表
   */
  export function getStudentList(params?: any) {
    return requestClient.get<PageResult<StudentForm>>('/teaching/student/list', { params });
  }

  /**
   * 获取学生详情
   */
  export function getStudentDetail(id: string) {
    return requestClient.get<StudentForm>(`/teaching/student/${id}`);
  }

  /**
   * 新增学生
   */
  export function addStudent(data: StudentForm) {
    return requestClient.postWithMsg<void>('/teaching/student', data);
  }

  /**
   * 更新学生
   */
  export function updateStudent(data: StudentForm) {
    return requestClient.putWithMsg<void>('/teaching/student', data);
  }

  /**
   * 创建/更新学生
   */
  export function saveStudent(data: StudentForm) {
    if (data.id) {
      return updateStudent(data);
    }
    return addStudent(data);
  }

  /**
   * 删除学生
   */
  export function deleteStudent(ids: string[]) {
    return requestClient.deleteWithMsg<void>(`/teaching/student/${ids.join(',')}`);
  }

  /**
   * 导出学生列表
   */
  export function studentExport(params?: any) {
    return commonExport('/teaching/student/export', params ?? {});
  }

  /**
   * 获取学生的选课列表
   */
  export function getStudentEnrollmentList(studentId: string, params?: any) {
    return requestClient.get<PageResult<EnrollmentForm>>(`/teaching/enrollment/student/${studentId}`, { params });
  }

  // ===== 课程分类管理 =====

  /**
   * 课程分类表单类型
   */
  export interface CategoryForm {
    id?: number;
    name: string;
    parentId?: number;
    sort?: number;
    status: string;
    remark?: string;
    createTime?: string;
    updateTime?: string;
    createBy?: string;
    updateBy?: string;
    children?: CategoryForm[];
  }

  /**
   * 获取分类列表
   */
  export function getCategoryList(params?: any) {
    return requestClient.get<PageResult<CategoryForm>>('/teaching/category/list', { params });
  }

  /**
   * 获取分类树
   */
  export function getCategoryTree() {
    return requestClient.get<CategoryForm[]>('/teaching/category/tree');
  }

  /**
   * 新增分类
   */
  export function addCategory(data: CategoryForm) {
    return requestClient.postWithMsg<void>('/teaching/category', data);
  }

  /**
   * 更新分类
   */
  export function updateCategory(data: CategoryForm) {
    return requestClient.putWithMsg<void>('/teaching/category', data);
  }

  /**
   * 删除分类
   */
  export function deleteCategory(ids: number[]) {
    return requestClient.deleteWithMsg<void>(`/teaching/category/${ids.join(',')}`);
  }

  // ===== 选课管理 =====

  /**
   * 选课记录类型
   */
  export interface EnrollmentForm {
    id?: number;
    studentId: number;
    courseId: number;
    enrollTime?: string;
    progress?: number;
    status: string;
    lastStudyTime?: string;
    createTime?: string;
    updateTime?: string;
    studentName?: string;
    courseName?: string;
  }

  /**
   * 获取选课列表
   */
  export function getEnrollmentList(params?: any) {
    return requestClient.get<PageResult<EnrollmentForm>>('/teaching/enrollment/list', { params });
  }

  /**
   * 学生选课
   */
  export function enrollCourse(studentId: number, courseId: number) {
    return requestClient.postWithMsg<void>('/teaching/enrollment', null, {
      params: { studentId, courseId },
    });
  }

  /**
   * 学生退课
   */
  export function dropCourse(studentId: number, courseId: number) {
    return requestClient.postWithMsg<void>('/teaching/enrollment/drop', null, {
      params: { studentId, courseId },
    });
  }

  /**
   * 更新学习进度
   */
  export function updateProgress(studentId: number, courseId: number, progress: number) {
    return requestClient.postWithMsg<void>('/teaching/enrollment/progress', null, {
      params: { studentId, courseId, progress },
    });
  }

  /**
   * 查询课程学习统计
   */
  export function getCourseStatistics(courseId: number) {
    return requestClient.get<{ totalStudents: number; enrolled: number; studying: number; completed: number; averageProgress: number }>(
      `/teaching/enrollment/statistics/course/${courseId}`
    );
  }

  /**
   * 查询学生学习统计
   */
  export function getStudentStatistics(studentId: number) {
    return requestClient.get<{ totalCourses: number; enrolled: number; studying: number; completed: number; totalProgress: number }>(
      `/teaching/enrollment/statistics/student/${studentId}`
    );
  }

  /**
   * 批量导入选课
   */
  export function batchEnroll(data: { studentId: number; courseId: number }[]) {
    return requestClient.postWithMsg<void>('/teaching/enrollment/batch', data);
  }

  // ===== 成绩管理 =====

  /**
   * 成绩记录类型
   */
  export interface GradeForm {
    id?: number;
    studentId: number;
    courseId: number;
    gradeType: string; // 0=平时成绩, 1=考试成绩, 2=总评成绩
    score: number;
    fullScore?: number;
    examTime?: string;
    remark?: string;
    createTime?: string;
    updateTime?: string;
    studentName?: string;
    studentNo?: string;
    courseName?: string;
  }

  /**
   * 获取成绩列表
   */
  export function getGradeList(params?: any) {
    return requestClient.get<PageResult<GradeForm>>('/teaching/grade/list', { params });
  }

  /**
   * 录入成绩
   */
  export function addGrade(data: GradeForm) {
    return requestClient.postWithMsg<void>('/teaching/grade', null, { params: data });
  }

  /**
   * 批量录入成绩
   */
  export function batchAddGrade(data: GradeForm[]) {
    return requestClient.postWithMsg<void>('/teaching/grade/batch', data);
  }

  /**
   * 修改成绩
   */
  export function updateGrade(id: number, score: number, remark?: string) {
    return requestClient.putWithMsg<void>('/teaching/grade', null, {
      params: { id, score, remark },
    });
  }

  /**
   * 查询课程成绩统计
   */
  export function getCourseGradeStatistics(courseId: number) {
    return requestClient.get<{
      totalStudents: number;
      averageScore: number;
      maxScore: number;
      minScore: number;
      passRate: number;
    }>(`/teaching/grade/statistics/course/${courseId}`);
  }

  /**
   * 查询学生成绩统计
   */
  export function getStudentGradeStatistics(studentId: number) {
    return requestClient.get<{
      totalCourses: number;
      averageScore: number;
      highestScore: number;
      lowestScore: number;
    }>(`/teaching/grade/statistics/student/${studentId}`);
  }

  /**
   * 查询课程成绩排名
   */
  export function getCourseGradeRanking(courseId: number) {
    return requestClient.get<{ studentId: number; studentName: string; score: number; rank: number }[]>(
      `/teaching/grade/ranking/${courseId}`
    );
  }

  /**
   * 删除成绩
   */
  export function deleteGrade(ids: number[]) {
    return requestClient.deleteWithMsg<void>(`/teaching/grade/${ids.join(',')}`);
  }
}
