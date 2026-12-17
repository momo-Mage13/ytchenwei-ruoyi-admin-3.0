import { requestClient } from '#/api/request';

/** 作业附件（教师作业要求附件 / 学生提交附件共用） */
export namespace AttachmentAPI {
  export interface Attachment {
    id: string;
    originalName: string;
    fileSize: number | string;
    contentType?: string;
    uploadBy?: string;
    createTime?: string;
  }

  const FORM_DATA = 'multipart/form-data;charset=UTF-8';

  export function upload(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return requestClient.post<Attachment>('/education/attachment/upload', formData, {
      headers: { 'Content-Type': FORM_DATA },
      timeout: 120_000,
    });
  }

  export function listByIds(ids: string) {
    return requestClient.get<Attachment[]>(`/education/attachment/list/${ids}`);
  }

  export function download(id: string) {
    return requestClient.get<Blob>(`/education/attachment/download/${id}`, {
      responseType: 'blob',
      timeout: 120_000,
      isTransformResponse: false,
    });
  }

  /** 下载并保存到本地 */
  export async function downloadAndSave(att: { id: string; originalName: string }) {
    const blob = await download(att.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.originalName;
    a.click();
    URL.revokeObjectURL(url);
  }

  export function fmtSize(bytes: number | string) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '0B';
    if (n < 1024) return `${n}B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)}KB`;
    return `${(n / 1024 / 1024).toFixed(1)}MB`;
  }
}
