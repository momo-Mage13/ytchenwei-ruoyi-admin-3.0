import { requestClient } from '#/api/request';

enum Api {
  knowledgeList = '/teaching/knowledge/list',
  knowledgeDelete = '/teaching/knowledge/remove',
  knowledgeSave = '/teaching/knowledge/save',
  knowledgeDetail = '/teaching/knowledge/detail',
  knowledgeFileDelete = '/teaching/knowledge/attach/remove',
  knowledgeFragmentList = '/teaching/knowledge/fragment/list',
  knowledgeEdit = '/teaching/knowledge/edit',
}

export function teachingKnowledgeList() {
  return requestClient.get<any>(Api.knowledgeList);
}

export function teachingKnowledgeDelete(id: string) {
  return requestClient.post<any>(`${Api.knowledgeDelete}/${id}`);
}

export function teachingKnowledgeSave(data: any) {
  return requestClient.post<any>(Api.knowledgeSave, data);
}

export function teachingKnowledgeDetail(id: string) {
  return requestClient.get<any>(`${Api.knowledgeDetail}/${id}`);
}

export function teachingKnowledgeFileDelete(id: string) {
  return requestClient.post<any>(`${Api.knowledgeFileDelete}/${id}`);
}

export function teachingKnowledgeFragmentList(docId: string) {
  return requestClient.get<any>(`${Api.knowledgeFragmentList}/${docId}`);
}

export function teachingKnowledgeEdit(data: any) {
  return requestClient.post<any>(Api.knowledgeEdit, data);
}
