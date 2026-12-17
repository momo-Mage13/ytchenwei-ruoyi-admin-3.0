import type * as Monaco from 'monaco-editor';

let monacoPromise: Promise<typeof Monaco> | null = null;

/**
 * 懒加载 Monaco（VS Code 编辑器内核）：仅首次进入含编码区的页面时拉取，
 * 同时挂载 editor worker 与各教学语言补全库。
 */
export function ensureMonaco(): Promise<typeof Monaco> {
  if (!monacoPromise) {
    monacoPromise = (async () => {
      // monaco 0.5x 的 exports 映射：包内子路径需写成 editor/editor.worker（映射到 esm/vs/ 下）
      const editorWorker = (
        await import('monaco-editor/editor/editor.worker?worker')
      ).default;
      (self as any).MonacoEnvironment = {
        getWorker: () => new editorWorker(),
      };
      const monaco = await import('monaco-editor');
      const { registerTeachingCompletions } = await import(
        './api-completions'
      );
      registerTeachingCompletions(monaco);
      return monaco;
    })();
  }
  return monacoPromise;
}

/** 业务语言码 → Monaco language id（一致，此处显式映射防脏值） */
export function toMonacoLanguage(lang?: string): string {
  switch (lang) {
    case 'cpp':
    case 'java':
    case 'python': {
      return lang;
    }
    default: {
      return 'c';
    }
  }
}
