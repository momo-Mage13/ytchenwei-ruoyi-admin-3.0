import { requestClient } from '#/api/request';
import { commonSseProcess } from '#/api/workflow/runtime';

export interface TeachingQaAskParams {
  knowledgeId: string;
  question: string;
  topK?: number;
  sessionId?: number;
}

export interface TeachingQaAnswer {
  answer: string;
  references: string[];
  sessionId?: number;
}

export interface TeachingQaSession {
  id: number;
  title: string;
  knowledgeId: string;
  updateTime?: string;
}

export interface TeachingQaMessage {
  id: number;
  sessionId: number;
  role: string;
  content: string;
  references?: string[];
  createTime?: string;
}

export function teachingQaAsk(data: TeachingQaAskParams) {
  return requestClient.post<TeachingQaAnswer>('/teaching/qa/ask', data);
}

export function teachingQaSessionList(params?: { knowledgeId?: string }) {
  return requestClient.get<TeachingQaSession[]>('/teaching/qa/session/list', {
    params,
  });
}

export function teachingQaSessionMessages(sessionId: number) {
  return requestClient.get<TeachingQaMessage[]>(
    '/teaching/qa/session/messages',
    {
      params: { sessionId },
    },
  );
}

export interface TeachingQaStreamHooks {
  onStart?: () => void;
  onMessage?: (chunk: string) => void;
  onDone?: (payload: TeachingQaAnswer) => void;
  onError?: (error: string) => void;
}

export async function teachingQaAskStream(
  data: TeachingQaAskParams,
  hooks?: TeachingQaStreamHooks,
  signal?: AbortSignal,
): Promise<TeachingQaAnswer> {
  let finalAnswer = '';
  let finalReferences: string[] = [];
  let finalSessionId: number | undefined;

  await commonSseProcess('/api/teaching/qa/ask/stream', {
    options: data,
    signal,
    startCallback: () => {
      hooks?.onStart?.();
    },
    thinkingDataReceived: () => {},
    messageReceived: (chunk: string) => {
      finalAnswer += chunk;
      hooks?.onMessage?.(chunk);
    },
    doneCallback: (chunk: string) => {
      try {
        const parsed = JSON.parse(chunk || '{}') as TeachingQaAnswer;
        finalAnswer = parsed.answer || finalAnswer;
        finalReferences = parsed.references || [];
        finalSessionId = parsed.sessionId;
        hooks?.onDone?.({
          answer: finalAnswer,
          references: finalReferences,
          sessionId: finalSessionId,
        });
      } catch {
        hooks?.onDone?.({
          answer: finalAnswer,
          references: finalReferences,
          sessionId: finalSessionId,
        });
      }
    },
    errorCallback: (error: string) => {
      hooks?.onError?.(error);
    },
  });

  return {
    answer: finalAnswer,
    references: finalReferences,
    sessionId: finalSessionId,
  };
}
