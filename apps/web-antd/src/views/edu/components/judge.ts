/** 解析判分judgeJson（兼容对象格式{language,cases[]}与旧数组格式） */
export function parseJudgeCases(judgeJson?: string): any[] {
  try {
    const obj = judgeJson ? JSON.parse(judgeJson) : null;
    if (Array.isArray(obj)) {
      return obj;
    }
    if (obj && Array.isArray(obj.cases)) {
      return obj.cases;
    }
  } catch {
    // 非法JSON按无结果处理
  }
  return [];
}
