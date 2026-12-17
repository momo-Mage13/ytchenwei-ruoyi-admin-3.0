import { requestClient } from '#/api/request';

/** 课堂出勤（状态：1出勤 2迟到 3请假 4旷课 5未记录） */
export namespace AttendanceAPI {
  export interface Record {
    id: string;
    studentId?: string;
    userId?: string;
    studentName?: string;
    studentNo?: string;
    clazz?: string;
    courseId: string;
    attendDate: string;
    status: number;
    remark?: string;
  }

  export function launch(courseId: string, date: string) {
    return requestClient.postWithMsg<void>('/education/attendance/launch', undefined, {
      params: { courseId, date },
    });
  }

  export function list(courseId: string, date: string) {
    return requestClient.get<Record[]>('/education/attendance/list', {
      params: { courseId, date },
    });
  }

  export function updateStatus(id: string, status: number, remark?: string) {
    return requestClient.putWithMsg<void>('/education/attendance/status', undefined, {
      params: { id, status, remark },
    });
  }

  export function checkin(courseId: string) {
    return requestClient.putWithMsg<void>('/education/attendance/checkin', undefined, {
      params: { courseId },
    });
  }

  export function my(courseId?: string) {
    return requestClient.get<Record[]>('/education/attendance/my', { params: { courseId } });
  }

  export function stats(courseId: string) {
    return requestClient.get<any>('/education/attendance/stats', { params: { courseId } });
  }
}
