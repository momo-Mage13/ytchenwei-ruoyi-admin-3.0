import { requestClient } from '#/api/request';

/**
 * 课程中心（P12）：课程资料 / 课程知识库 / 课程知识图谱 / 选课管理 / 学生课程中心
 */
export namespace CourseCenterApi {
  // ===== 配套资料 =====

  export interface CourseMaterial {
    id: string;
    courseId: string;
    category: string;
    title: string;
    attachmentId?: string;
    sort?: number;
    fileName?: string;
    fileSize?: number | string;
    contentType?: string;
    createTime?: string;
  }

  export const MATERIAL_CATEGORY: Record<string, string> = {
    courseware: '课件',
    lesson_plan: '教案',
    textbook: '教材',
    other: '其他',
  };

  const FORM_DATA = 'multipart/form-data;charset=UTF-8';

  export function listMaterials(courseId: string) {
    return requestClient.get<CourseMaterial[]>(
      `/education/courseMaterial/list/${courseId}`,
    );
  }

  export function addMaterial(
    data: { courseId: string; category: string; title: string; sort?: number },
    file: File,
    syncKb: boolean,
  ) {
    const formData = new FormData();
    formData.append('courseId', data.courseId);
    formData.append('category', data.category);
    formData.append('title', data.title);
    if (data.sort !== undefined) formData.append('sort', String(data.sort));
    formData.append('syncKb', String(syncKb));
    formData.append('file', file);
    return requestClient.post<void>('/education/courseMaterial/add', formData, {
      headers: { 'Content-Type': FORM_DATA },
      timeout: 180_000,
    });
  }

  export function removeMaterials(ids: string[]) {
    return requestClient.deleteWithMsg<void>(
      `/education/courseMaterial/${ids.join(',')}`,
    );
  }

  // ===== 课程知识库 =====

  export interface KbInfo {
    courseId: string;
    knowledgeId?: string | null;
    kname?: string | null;
    description?: string | null;
    docCount: number | string;
    fragmentCount: number | string;
  }

  export function getKbInfo(courseId: string) {
    return requestClient.get<KbInfo>(`/education/courseKb/${courseId}`);
  }

  export function syncKbDoc(courseId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return requestClient.post<void>(
      `/education/courseKb/${courseId}/sync`,
      formData,
      { headers: { 'Content-Type': FORM_DATA }, timeout: 180_000 },
    );
  }

  /** 知识库文档分页（复用 /teaching/knowledge/detail，kid 用数字 id 字符串） */
  export function listKbDocs(knowledgeId: string) {
    return requestClient.get<{
      rows: Array<{
        id: string;
        docId: string;
        docName: string;
        docType: string;
        createTime?: string;
      }>;
      total: number | string;
    }>(`/teaching/knowledge/detail/${knowledgeId}`, {
      params: { pageNum: 1, pageSize: 50 },
    });
  }

  // ===== 课程知识图谱 =====

  export interface GraphNode {
    id: string;
    label: string;
    type?: string;
    description?: string;
  }

  export interface GraphEdge {
    source: string;
    target: string;
    label?: string;
    weight?: number;
  }

  export interface CourseGraph {
    courseId: string;
    /** 0未构建 1构建中 2就绪 3失败 */
    status: string;
    nodes: string;
    edges: string;
    entityCount?: number;
    relationCount?: number;
    buildTime?: string;
    errorMsg?: string;
  }

  export function getCourseGraph(courseId: string) {
    return requestClient.get<CourseGraph>(`/education/courseGraph/${courseId}`);
  }

  export function buildCourseGraph(courseId: string) {
    return requestClient.post<CourseGraph>(
      `/education/courseGraph/build/${courseId}`,
      undefined,
      { timeout: 300_000 },
    );
  }

  // ===== 选课管理 =====

  export interface StudentRow {
    id: string;
    studentNo: string;
    name: string;
    gender?: number;
    clazz?: string;
    major?: string;
  }

  export function listEnrolled(courseId: string) {
    return requestClient.get<StudentRow[]>(
      `/education/courseEnrollment/list/${courseId}`,
    );
  }

  export function listAddable(courseId: string) {
    return requestClient.get<StudentRow[]>(
      `/education/courseEnrollment/addable/${courseId}`,
    );
  }

  export function enrollStudents(courseId: string, studentIds: string[]) {
    return requestClient.postWithMsg<void>(
      '/education/courseEnrollment/add',
      { courseId, studentIds },
    );
  }

  export function removeStudents(courseId: string, studentIds: string[]) {
    return requestClient.postWithMsg<void>(
      '/education/courseEnrollment/remove',
      { courseId, studentIds },
    );
  }

  // ===== 学生课程中心 =====

  export interface MyCourse {
    id: string;
    courseName: string;
    courseCode?: string;
    courseCategory?: string;
    teacher?: string;
    courseHour?: number;
    courseIntro?: string;
    materialCount: number | string;
    homeworkCount: number | string;
    knowledgeId?: string | null;
    kbName?: string | null;
    graphStatus?: string;
    enrollTime?: string;
  }

  export interface MyCourseDetail {
    courseId: string;
    courseName: string;
    courseCode?: string;
    courseCategory?: string;
    teacher?: string;
    courseHour?: number;
    courseIntro?: string;
    courseTarget?: string;
    knowledgeId?: string | null;
    materials: CourseMaterial[];
    graph: CourseGraph;
    homework: Array<Record<string, any>>;
    kb: KbInfo;
  }

  export function myCourses() {
    return requestClient.get<MyCourse[]>('/education/courseCenter/my/list');
  }

  export function myCourseDetail(courseId: string) {
    return requestClient.get<MyCourseDetail>(
      `/education/courseCenter/my/${courseId}`,
    );
  }
}
