import { requestClient as request } from '#/api/request';
import { commonExport } from '#/api/helper';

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
    return request.post<{
      reply: string;
      suggestions: string[];
    }>('/teaching/assistant/chat', data);
  }

  /**
   * 获取课程列表
   */
  export function getCourseList(params: any) {
    return request.get('/teaching/course/list', { params });
  }

  /**
   * 获取课程详情
   */
  export function getCourseDetail(id: string) {
    return request.get(`/teaching/course/${id}`);
  }

  /**
   * 创建/更新课程
   */
  export function saveCourse(data: CourseForm) {
    return request.post('/teaching/course', data);
  }

  /**
   * 删除课程
   */
  export function deleteCourse(ids: string[]) {
    return request.delete('/teaching/course', { data: ids });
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
    return request.get('/teaching/stats/learning', { params });
  }

  /**
   * AI 生成课程内容
   */
  export function generateCourseContent(prompt: string) {
    return request.post<{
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
    return request.post<{
      score: number;
      feedback: string;
      suggestions: string[];
    }>('/teaching/ai/grade-assignment', data);
  }

  /**
   * 获取学生列表
   */
  export function getStudentList(params: any) {
    return request.get('/teaching/student/list', { params });
  }

  /**
   * 获取学生详情
   */
  export function getStudentDetail(id: string) {
    return request.get(`/teaching/student/${id}`);
  }

  /**
   * 创建/更新学生
   */
  export function saveStudent(data: StudentForm) {
    return request.post('/teaching/student', data);
  }

  /**
   * 删除学生
   */
  export function deleteStudent(ids: string[]) {
    return request.delete('/teaching/student', { data: ids });
  }

  /**
   * 导出学生列表
   */
  export function studentExport(params?: any) {
    return commonExport('/teaching/student/export', params ?? {});
  }
}
