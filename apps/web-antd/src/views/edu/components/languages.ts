/** 判分支持的开发语言（与后端 JudgeLanguage 对应） */
export const LANGUAGE_OPTIONS = [
  { label: 'C', value: 'c' },
  { label: 'C++', value: 'cpp' },
  { label: 'Java', value: 'java' },
  { label: 'Python', value: 'python' },
] as const;

export function languageLabel(code?: string): string {
  return LANGUAGE_OPTIONS.find((o) => o.value === code)?.label ?? 'C';
}

export const LANGUAGE_COLOR: Record<string, string> = {
  c: 'blue',
  cpp: 'purple',
  java: 'orange',
  python: 'green',
};
