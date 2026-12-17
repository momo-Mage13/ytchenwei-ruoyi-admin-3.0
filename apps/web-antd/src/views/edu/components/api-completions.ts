import type * as Monaco from 'monaco-editor';

/**
 * 面向教学的离线补全库：四语言常用关键字、代码模板、以及 "." 触发的
 * 常用对象方法列表（浏览器内无语言服务器，按教学高频 API 人工整理）。
 */

interface MemberItem {
  label: string;
  detail: string;
  insert?: string;
}

interface LangPack {
  keywords: { label: string; detail: string }[];
  snippets: { label: string; detail: string; insert: string }[];
  /** 已知接收者（如 cout、System.out）→ 精确方法表 */
  members: Record<string, MemberItem[]>;
  /** 未知接收者打 "." 时给出的通用高频方法（detail 标注适用类型） */
  commonMembers: MemberItem[];
  /** :: 前缀（C++ std::）触发 */
  namespaceMembers?: MemberItem[];
  /** #include < 触发的头文件 */
  headers?: { label: string; detail: string }[];
}

const K = (list: [string, string][]) => list.map(([label, detail]) => ({ label, detail }));

const C_PACK: LangPack = {
  keywords: K([
    ['int', '整型'], ['char', '字符型'], ['float', '单精度浮点'], ['double', '双精度浮点'],
    ['void', '无返回值'], ['long', '长整型'], ['const', '常量'], ['static', '静态'],
    ['struct', '结构体'], ['typedef', '类型别名'], ['sizeof', '求字节数'], ['FILE', '文件指针类型'],
    ['if', '条件'], ['else', '否则'], ['switch', '多分支'], ['case', '分支标号'],
    ['for', 'for循环'], ['while', 'while循环'], ['do', 'do-while'], ['break', '跳出循环'],
    ['continue', '继续下一轮'], ['return', '返回'], ['NULL', '空指针'], ['EOF', '文件结束标志(-1)'],
  ]),
  snippets: [
    {
      label: 'main',
      detail: 'main函数框架',
      insert: '#include <stdio.h>\n\nint main()\n{\n    $0\n    return 0;\n}\n',
    },
    {
      label: 'scanf',
      detail: '读入两个整数',
      insert: 'int a, b;\nscanf("%d %d", &a, &b);\n',
    },
    {
      label: 'printf',
      detail: '输出整数/两位小数',
      insert: 'printf("%d\\n", x);\nprintf("%.2f\\n", y);\n',
    },
    {
      label: 'fori',
      detail: '0..n-1 for循环',
      insert: 'for (int i = 0; i < n; i++)\n{\n    $0\n}\n',
    },
    {
      label: 'while-scanf',
      detail: '循环读到输入结束',
      insert: 'int x;\nwhile (scanf("%d", &x) != EOF)\n{\n    $0\n}\n',
    },
    {
      label: 'func',
      detail: '自定义函数',
      insert: 'int myFunc(int n)\n{\n    $0\n    return 0;\n}\n',
    },
  ],
  members: {},
  commonMembers: [
    { label: 'printf', detail: 'stdio.h 标准输出' },
    { label: 'scanf', detail: 'stdio.h 格式化读入' },
  ],
  headers: [
    { label: 'stdio.h', detail: 'printf/scanf/fgets 等输入输出' },
    { label: 'stdlib.h', detail: 'malloc/free/abs/qsort 等' },
    { label: 'string.h', detail: 'strlen/strcmp/strcpy 等字符串' },
    { label: 'math.h', detail: 'sqrt/pow/fabs/floor 等数学' },
    { label: 'ctype.h', detail: 'isdigit/isalpha/tolower 等字符判断' },
    { label: 'time.h', detail: 'time/clock 时间函数' },
  ],
};

const STREAM_MEMBERS: MemberItem[] = [
  { label: 'get()', detail: 'cin/cout·读/写一个字符' },
  { label: 'getline()', detail: 'cin·读一整行到string' },
  { label: 'ignore()', detail: 'cin·跳过字符(常用于清掉换行)' },
  { label: 'peek()', detail: 'cin·看下一个字符但不读走' },
  { label: 'put()', detail: 'cout·输出一个字符' },
  { label: 'precision()', detail: 'cin/cout·设置有效位数' },
  { label: 'width()', detail: 'cin/cout·设置字段宽度' },
  { label: 'fail()', detail: 'cin/cout·流是否出错' },
  { label: 'eof()', detail: 'cin/cout·是否读到末尾' },
  { label: 'good()', detail: 'cin/cout·流状态是否正常' },
  { label: 'sync()', detail: 'cin/cout·清空缓冲区' },
];

const STRING_MEMBERS: MemberItem[] = [
  { label: 'size()', detail: 'string·长度' },
  { label: 'length()', detail: 'string·长度' },
  { label: 'substr(start, len)', detail: 'string·取子串' },
  { label: 'find(s)', detail: 'string·查找子串，找不到返回string::npos' },
  { label: 'rfind(s)', detail: 'string·从后往前查找' },
  { label: 'at(i)', detail: 'string·取第i个字符(越界抛异常)' },
  { label: 'c_str()', detail: 'string·转C风格char*' },
  { label: 'append(s)', detail: 'string·末尾追加' },
  { label: 'insert(pos, s)', detail: 'string·在pos处插入' },
  { label: 'erase(pos, len)', detail: 'string·删除从pos起len个字符' },
  { label: 'replace(pos, len, s)', detail: 'string·替换子串' },
  { label: 'compare(s)', detail: 'string·比较，返回0相等' },
  { label: 'empty()', detail: 'string·是否为空' },
  { label: 'push_back(ch)', detail: 'string·末尾加一个字符' },
  { label: 'resize(n)', detail: 'string·调整长度' },
];

const VECTOR_MEMBERS: MemberItem[] = [
  { label: 'push_back(x)', detail: 'vector/string·尾部添加元素' },
  { label: 'pop_back()', detail: 'vector·删除末尾元素' },
  { label: 'size()', detail: 'vector/string·元素个数' },
  { label: 'empty()', detail: 'vector/string·是否为空' },
  { label: 'clear()', detail: 'vector/string·清空' },
  { label: 'at(i)', detail: 'vector/string·带越界检查的访问' },
  { label: 'front()', detail: 'vector·第一个元素' },
  { label: 'back()', detail: 'vector·最后一个元素' },
  { label: 'insert(pos, x)', detail: 'vector·在pos前插入' },
  { label: 'erase(pos)', detail: 'vector·删除pos处元素' },
  { label: 'resize(n)', detail: 'vector·调整大小' },
  { label: 'begin()', detail: 'vector/string·头迭代器(配合sort)' },
  { label: 'end()', detail: 'vector/string·尾迭代器' },
];

const CPP_PACK: LangPack = {
  keywords: K([
    ['include', '#include 头文件'], ['using', 'using namespace std'], ['namespace', '命名空间'],
    ['std', '标准命名空间'], ['cin', '标准输入流'], ['cout', '标准输出流'], ['endl', '换行并刷新'],
    ['int', '整型'], ['double', '双精度浮点'], ['float', '单精度浮点'], ['char', '字符型'],
    ['bool', '布尔'], ['void', '无返回值'], ['string', '字符串(string头文件)'],
    ['vector', '动态数组(vector头文件)'], ['pair', '二元组'], ['auto', '自动类型推导'],
    ['const', '常量'], ['struct', '结构体'], ['class', '类'], ['public', '公有'],
    ['private', '私有'], ['template', '模板'], ['new', '堆上分配'], ['delete', '释放'],
    ['if', '条件'], ['else', '否则'], ['for', 'for循环'], ['while', 'while循环'],
    ['switch', '多分支'], ['case', '分支'], ['break', '跳出'], ['continue', '继续'],
    ['return', '返回'], ['size_t', '无符号大小类型'], ['fixed', '定点输出(via <ios>)'],
    ['setprecision', '精度控制(<iomanip>)'],
  ]),
  snippets: [
    {
      label: 'main',
      detail: 'main函数框架',
      insert: '#include <iostream>\nusing namespace std;\n\nint main()\n{\n    $0\n    return 0;\n}\n',
    },
    {
      label: 'io',
      detail: '读入两个整数并输出',
      insert: 'int a, b;\ncin >> a >> b;\ncout << a + b << endl;\n',
    },
    {
      label: 'fori',
      detail: '0..n-1 for循环',
      insert: 'for (int i = 0; i < n; i++)\n{\n    $0\n}\n',
    },
    {
      label: 'vector',
      detail: 'vector常用套路',
      insert: '#include <vector>\nvector<int> v;\nfor (int i = 0; i < n; i++)\n{\n    int x; cin >> x;\n    v.push_back(x);\n}\nsort(v.begin(), v.end());\n',
    },
    {
      label: 'prec',
      detail: '保留两位小数输出',
      insert: '#include <iomanip>\ncout << fixed << setprecision(2) << x << endl;\n',
    },
  ],
  members: {
    cin: STREAM_MEMBERS,
    cout: STREAM_MEMBERS,
    string: STRING_MEMBERS,
    str: STRING_MEMBERS,
    s: STRING_MEMBERS,
    vector: VECTOR_MEMBERS,
    v: VECTOR_MEMBERS,
  },
  commonMembers: [...VECTOR_MEMBERS, ...STREAM_MEMBERS.slice(0, 4)],
  namespaceMembers: [
    { label: 'vector<T>', detail: '动态数组 #include <vector>' },
    { label: 'string', detail: '字符串 #include <string>' },
    { label: 'sort(first, last)', detail: '排序 #include <algorithm>' },
    { label: 'max(a, b)', detail: '较大值' },
    { label: 'min(a, b)', detail: '较小值' },
    { label: 'abs(x)', detail: '绝对值' },
    { label: 'swap(a, b)', detail: '交换' },
    { label: 'reverse(first, last)', detail: '反转区间' },
    { label: 'count(first, last, x)', detail: '统计x出现次数' },
    { label: 'find(first, last, x)', detail: '查找，返回迭代器' },
    { label: 'cin', detail: '标准输入流' },
    { label: 'cout', detail: '标准输出流' },
    { label: 'endl', detail: '换行' },
    { label: 'fixed', detail: '定点输出' },
    { label: 'setprecision(n)', detail: '有效位数 #include <iomanip>' },
    { label: 'accumulate(first, last, 0)', detail: '求和 #include <numeric>' },
    { label: 'sort(v.begin(), v.end(), greater<int>())', detail: '从大到小排序' },
  ],
  headers: [
    { label: 'iostream', detail: 'cin/cout' },
    { label: 'vector', detail: 'vector容器' },
    { label: 'string', detail: 'string类' },
    { label: 'algorithm', detail: 'sort/max/min/reverse' },
    { label: 'iomanip', detail: 'setprecision/fixed' },
    { label: 'cmath', detail: 'sqrt/pow等数学' },
    { label: 'numeric', detail: 'accumulate' },
    { label: 'cstdio', detail: 'printf/scanf' },
  ],
};

const JAVA_OUT_MEMBERS: MemberItem[] = [
  { label: 'println(x)', detail: 'System.out·输出并换行' },
  { label: 'print(x)', detail: 'System.out·输出不换行' },
  { label: 'printf(fmt, args)', detail: 'System.out·格式化输出，如printf("%.2f%n", x)' },
];

const JAVA_PACK: LangPack = {
  keywords: K([
    ['public', '访问修饰符'], ['class', '类'], ['static', '静态'], ['void', '无返回值'],
    ['main', '入口方法'], ['String', '字符串类型'], ['String[]', '字符串数组args'],
    ['int', '整型'], ['double', '双精度浮点'], ['float', '单精度浮点'], ['char', '字符型'],
    ['boolean', '布尔'], ['long', '长整型'], ['final', '常量/不可覆盖'], ['new', '创建对象'],
    ['import', '导入类'], ['package', '包声明'], ['Scanner', '输入扫描器(java.util)'],
    ['System', '系统类'], ['Math', '数学类'], ['Integer', '整数包装类'],
    ['Double', '浮点包装类'], ['Arrays', '数组工具类(java.util)', ], ['this', '当前对象'],
    ['extends', '继承'], ['implements', '实现接口'], ['interface', '接口'],
    ['if', '条件'], ['else', '否则'], ['for', 'for循环'], ['while', 'while循环'],
    ['switch', '多分支'], ['case', '分支'], ['break', '跳出'], ['continue', '继续'],
    ['return', '返回'], ['try', '异常捕获'], ['catch', '捕获异常'], ['throw', '抛出异常'],
  ]),
  snippets: [
    {
      label: 'main',
      detail: 'Main类+main方法框架',
      insert: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        $0\n        sc.close();\n    }\n}\n',
    },
    {
      label: 'io',
      detail: '读入两个整数并输出和',
      insert: 'int a = sc.nextInt(), b = sc.nextInt();\nSystem.out.println(a + b);\n',
    },
    {
      label: 'fori',
      detail: '0..n-1 for循环',
      insert: 'for (int i = 0; i < n; i++) {\n    $0\n}\n',
    },
    {
      label: 'printf',
      detail: '保留两位小数输出',
      insert: 'System.out.printf("%.2f%n", x);\n',
    },
  ],
  members: {
    out: JAVA_OUT_MEMBERS,
    System: [
      { label: 'out.println(x)', detail: 'System.out·输出并换行' },
      { label: 'out.print(x)', detail: 'System.out·输出不换行' },
      { label: 'out.printf(fmt, args)', detail: 'System.out·格式化输出' },
      { label: 'in', detail: 'System.in·标准输入流(配合Scanner)' },
      { label: 'exit(code)', detail: 'System·退出程序' },
      { label: 'currentTimeMillis()', detail: 'System·毫秒时间戳' },
      { label: 'arraycopy(src, sp, dst, dp, len)', detail: 'System·数组复制' },
    ],
    sc: [
      { label: 'nextInt()', detail: 'Scanner·读一个整数' },
      { label: 'nextDouble()', detail: 'Scanner·读一个小数' },
      { label: 'next()', detail: 'Scanner·读一个单词' },
      { label: 'nextLine()', detail: 'Scanner·读一整行' },
      { label: 'hasNext()', detail: 'Scanner·是否还有输入' },
      { label: 'hasNextInt()', detail: 'Scanner·下一个是否整数' },
      { label: 'close()', detail: 'Scanner·关闭' },
    ],
    s: [
      { label: 'length()', detail: 'String·长度' },
      { label: 'charAt(i)', detail: 'String·第i个字符' },
      { label: 'substring(a, b)', detail: 'String·子串[a,b)' },
      { label: 'indexOf(s)', detail: 'String·查找，-1未找到' },
      { label: 'equals(s)', detail: 'String·内容相等(勿用==)' },
      { label: 'equalsIgnoreCase(s)', detail: 'String·忽略大小写比较' },
      { label: 'compareTo(s)', detail: 'String·字典序比较' },
      { label: 'toUpperCase()', detail: 'String·转大写' },
      { label: 'toLowerCase()', detail: 'String·转小写' },
      { label: 'trim()', detail: 'String·去首尾空格' },
      { label: 'split(regex)', detail: 'String·按分隔符拆成String[]' },
      { label: 'replace(a, b)', detail: 'String·替换' },
      { label: 'contains(s)', detail: 'String·是否包含' },
      { label: 'startsWith(s)', detail: 'String·前缀' },
      { label: 'endsWith(s)', detail: 'String·后缀' },
      { label: 'isEmpty()', detail: 'String·是否为空' },
      { label: 'toCharArray()', detail: 'String·转char[]' },
    ],
    str: [
      { label: 'length()', detail: 'String·长度' },
      { label: 'charAt(i)', detail: 'String·第i个字符' },
      { label: 'substring(a, b)', detail: 'String·子串[a,b)' },
      { label: 'equals(s)', detail: 'String·内容相等(勿用==)' },
      { label: 'split(regex)', detail: 'String·按分隔符拆分' },
      { label: 'trim()', detail: 'String·去首尾空格' },
    ],
    Math: [
      { label: 'abs(x)', detail: 'Math·绝对值' },
      { label: 'max(a, b)', detail: 'Math·较大值' },
      { label: 'min(a, b)', detail: 'Math·较小值' },
      { label: 'sqrt(x)', detail: 'Math·平方根' },
      { label: 'pow(a, b)', detail: 'Math·a的b次方' },
      { label: 'floor(x)', detail: 'Math·向下取整' },
      { label: 'ceil(x)', detail: 'Math·向上取整' },
      { label: 'round(x)', detail: 'Math·四舍五入' },
      { label: 'random()', detail: 'Math·[0,1)随机数' },
    ],
    Integer: [
      { label: 'parseInt(s)', detail: 'Integer·字符串转int' },
      { label: 'toString(x)', detail: 'Integer·int转字符串' },
      { label: 'valueOf(s)', detail: 'Integer·转Integer对象' },
      { label: 'MAX_VALUE', detail: 'Integer·int最大值' },
      { label: 'MIN_VALUE', detail: 'Integer·int最小值' },
    ],
    Arrays: [
      { label: 'sort(arr)', detail: 'Arrays·数组排序' },
      { label: 'toString(arr)', detail: 'Arrays·数组内容转字符串打印' },
      { label: 'fill(arr, x)', detail: 'Arrays·全部填充为x' },
      { label: 'copyOf(arr, n)', detail: 'Arrays·复制前n个' },
      { label: 'binarySearch(arr, x)', detail: 'Arrays·二分查找(需已排序)' },
    ],
  },
  commonMembers: [
    { label: 'length()', detail: 'String·长度' },
    { label: 'charAt(i)', detail: 'String·第i个字符' },
    { label: 'equals(s)', detail: 'String·比较内容' },
    { label: 'nextInt()', detail: 'Scanner·读整数' },
    { label: 'println(x)', detail: 'System.out·输出并换行' },
    { label: 'print(x)', detail: 'System.out·输出' },
    { label: 'abs(x)', detail: 'Math·绝对值' },
    { label: 'sort(arr)', detail: 'Arrays·排序' },
  ],
};

const PY_STR_MEMBERS: MemberItem[] = [
  { label: 'upper()', detail: 'str·转大写' },
  { label: 'lower()', detail: 'str·转小写' },
  { label: 'strip()', detail: 'str·去首尾空白' },
  { label: 'split(sep)', detail: 'str·按分隔符拆成list' },
  { label: 'join(iter)', detail: 'str·以当前串连接可迭代对象' },
  { label: 'replace(a, b)', detail: 'str·替换' },
  { label: 'find(s)', detail: 'str·查找位置，-1未找到' },
  { label: 'count(s)', detail: 'str·统计出现次数' },
  { label: 'startswith(s)', detail: 'str·前缀' },
  { label: 'endswith(s)', detail: 'str·后缀' },
  { label: 'format(...)', detail: 'str·格式化' },
  { label: 'isdigit()', detail: 'str·是否全数字' },
  { label: 'isalpha()', detail: 'str·是否全字母' },
];

const PY_LIST_MEMBERS: MemberItem[] = [
  { label: 'append(x)', detail: 'list·尾部追加' },
  { label: 'pop()', detail: 'list·弹出末尾(可带下标)' },
  { label: 'remove(x)', detail: 'list·按值删除第一个' },
  { label: 'insert(i, x)', detail: 'list·在i处插入' },
  { label: 'extend(lst)', detail: 'list·合并另一个列表' },
  { label: 'sort()', detail: 'list·原地排序(reverse=True降序)' },
  { label: 'sorted()', detail: '返回新排序列表(不改动原表)' },
  { label: 'reverse()', detail: 'list·原地反转' },
  { label: 'index(x)', detail: 'list·查下标' },
  { label: 'count(x)', detail: 'list·计数' },
  { label: 'clear()', detail: 'list·清空' },
  { label: 'copy()', detail: 'list·浅拷贝' },
];

const PY_DICT_MEMBERS: MemberItem[] = [
  { label: 'keys()', detail: 'dict·所有键' },
  { label: 'values()', detail: 'dict·所有值' },
  { label: 'items()', detail: 'dict·(键,值)对，用于遍历' },
  { label: 'get(k, 默认)', detail: 'dict·取值，键不存在返回默认' },
  { label: 'pop(k)', detail: 'dict·删除并返回' },
  { label: 'update(d)', detail: 'dict·批量更新' },
  { label: 'setdefault(k, v)', detail: 'dict·不存在则设默认' },
  { label: 'clear()', detail: 'dict·清空' },
];

const PYTHON_PACK: LangPack = {
  keywords: K([
    ['def', '定义函数'], ['return', '返回'], ['if', '条件'], ['elif', '否则如果'],
    ['else', '否则'], ['for', 'for循环'], ['while', 'while循环'], ['in', '成员/遍历'],
    ['range', 'range(n)生成0..n-1'], ['break', '跳出'], ['continue', '继续'],
    ['import', '导入模块'], ['from', '从模块导入'], ['as', '别名'], ['class', '定义类'],
    ['lambda', '匿名函数'], ['pass', '空语句占位'], ['True', '真'], ['False', '假'],
    ['None', '空值'], ['and', '与'], ['or', '或'], ['not', '非'],
    ['print', '打印(可多个参数sep/end)', ], ['input', '读一行字符串'],
    ['int', '转整数'], ['float', '转浮点'], ['str', '转字符串'], ['len', '长度/元素个数'],
    ['list', '列表'], ['dict', '字典'], ['set', '集合'], ['tuple', '元组'],
    ['sum', '求和'], ['min', '最小值'], ['max', '最大值'], ['sorted', '排序新列表'],
    ['map', 'map(int, xs)批量转换'], ['enumerate', '带下标遍历'], ['zip', '并行打包遍历'],
    ['abs', '绝对值'], ['round', '四舍五入(round(x,2))'], ['f"', 'f-string格式化'],
  ]),
  snippets: [
    {
      label: 'input2',
      detail: '一行读入两个整数',
      insert: 'a, b = map(int, input().split())\n',
    },
    {
      label: 'inputn',
      detail: '读n再读n个整数列表',
      insert: 'n = int(input())\nxs = list(map(int, input().split()))\n',
    },
    {
      label: 'fori',
      detail: '遍历0..n-1',
      insert: 'for i in range(n):\n    $0\n',
    },
    {
      label: 'forx',
      detail: '直接遍历列表元素',
      insert: 'for x in xs:\n    $0\n',
    },
    {
      label: 'f2',
      detail: '保留两位小数输出',
      insert: 'print(f"{x:.2f}")\n',
    },
    {
      label: 'main',
      detail: '主入口框架',
      insert: 'def main():\n    $0\n\n\nif __name__ == "__main__":\n    main()\n',
    },
  ],
  members: {
    s: PY_STR_MEMBERS,
    name: PY_STR_MEMBERS,
    xs: PY_LIST_MEMBERS,
    lst: PY_LIST_MEMBERS,
    d: PY_DICT_MEMBERS,
    scores: PY_LIST_MEMBERS,
  },
  commonMembers: [
    ...PY_LIST_MEMBERS.slice(0, 6),
    ...PY_STR_MEMBERS.slice(0, 6),
    ...PY_DICT_MEMBERS.slice(0, 4),
    { label: 'read()', detail: 'file·读全文' },
    { label: 'readline()', detail: 'file·读一行' },
    { label: 'write(s)', detail: 'file·写入' },
  ],
};

const PACKS: Record<string, LangPack | undefined> = {
  c: C_PACK,
  cpp: CPP_PACK,
  java: JAVA_PACK,
  python: PYTHON_PACK,
};

/** 识别光标前的接收者：cout. / System.out. / v.push / std::sort 等 */
function receiverOf(linePrefix: string): string {
  const m = /([A-Za-z_][\w]*)(?:\.[A-Za-z_][\w.]*)*\s*[.:]\s*[\w()]*$/.exec(
    linePrefix,
  );
  if (!m) {
    return '';
  }
  return m[1] || '';
}

export function registerTeachingCompletions(monaco: typeof Monaco): void {
  for (const [langId, pack] of Object.entries(PACKS)) {
    if (!pack) {
      continue;
    }

    const buildItems = (
      model: Monaco.editor.ITextModel,
      position: Monaco.Position,
      items: { label: string; detail: string; insert?: string }[],
      kind: Monaco.languages.CompletionItemKind,
    ) => {
      const word = model.getWordUntilPosition(position);
      const range: Monaco.IRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const suggestions: Monaco.languages.CompletionItem[] = items.map(
        (it) => ({
          label: it.label,
          kind,
          insertText: it.insert ?? it.label,
          detail: it.detail,
          range,
        }),
      );
      return { suggestions };
    };

    monaco.languages.registerCompletionItemProvider(langId, {
      triggerCharacters: ['.', ':', '<'],
      provideCompletionItems(model, position) {
        const linePrefix = model
          .getLineContent(position.lineNumber)
          .slice(0, position.column - 1);

        // #include <头文件补全
        if (pack.headers && /#\s*include\s*<[\w.]*$/.test(linePrefix)) {
          return buildItems(model, position, pack.headers, monaco.languages.CompletionItemKind.Module);
        }

        // C++ std:: 命名空间补全
        if (langId === 'cpp' && /std\s*::\s*[\w<]*$/.test(linePrefix)) {
          return buildItems(
            model,
            position,
            pack.namespaceMembers ?? [],
            monaco.languages.CompletionItemKind.Function,
          );
        }

        // 对象成员补全：识别已知接收者，否则给通用高频方法
        if (/(?:^|[^:\w])([A-Za-z_][\w]*)\s*\.\s*[\w()]*$/.test(linePrefix)) {
          const receiver = receiverOf(linePrefix);
          const known = pack.members[receiver];
          let items = known ?? pack.commonMembers;
          if (langId === 'java' && /System\s*\.\s*out\s*\.\s*[\w()]*$/.test(linePrefix)) {
            items = pack.members.out ?? items;
          }
          if (langId === 'java' && /System\s*\.\s*[\w()]*$/.test(linePrefix)) {
            items = pack.members.System ?? items;
          }
          return buildItems(
            model,
            position,
            items,
            monaco.languages.CompletionItemKind.Method,
          );
        }

        // 普通输入：关键字 + 代码模板（word-based suggestions 负责补全已写过的变量名）
        const suggestions = [
          ...buildItems(
            model,
            position,
            pack.keywords,
            monaco.languages.CompletionItemKind.Keyword,
          ).suggestions,
          ...pack.snippets.map(
            (sn): Monaco.languages.CompletionItem => ({
              label: sn.label,
              kind: monaco.languages.CompletionItemKind.Snippet,
              detail: sn.detail,
              insertText: sn.insert,
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              range: {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: model.getWordUntilPosition(position).startColumn,
                endColumn: model.getWordUntilPosition(position).endColumn,
              },
            }),
          ),
        ];
        return { suggestions };
      },
    });
  }
}
