import type { FormSchemaGetter } from '#/adapter/form';

export const formSchema: FormSchemaGetter = () => [
  {
    fieldName: 'name',
    label: '姓名',
    component: 'Input',
    rules: 'required',
    componentProps: {
      placeholder: '请输入姓名',
    },
  },
  {
    fieldName: 'age',
    label: '年龄',
    component: 'InputNumber',
    rules: 'required',
    componentProps: {
      placeholder: '请输入年龄',
      min: 1,
      max: 150,
    },
  },
  {
    fieldName: 'gender',
    label: '性别',
    component: 'RadioGroup',
    rules: 'required',
    defaultValue: 'male',
    componentProps: {
      options: [
        { label: '男', value: 'male' },
        { label: '女', value: 'female' },
      ],
    },
  },
  {
    fieldName: 'email',
    label: '邮箱',
    component: 'Input',
    rules: 'email',
    componentProps: {
      placeholder: '请输入邮箱地址',
    },
  },
  {
    fieldName: 'phone',
    label: '手机号',
    component: 'Input',
    rules: 'required',
    componentProps: {
      placeholder: '请输入手机号',
    },
  },
  {
    fieldName: 'address',
    label: '地址',
    component: 'Input',
    componentProps: {
      placeholder: '请输入详细地址',
    },
  },
  {
    fieldName: 'city',
    label: '城市',
    component: 'Select',
    componentProps: {
      placeholder: '请选择城市',
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' },
        { label: '广州', value: 'guangzhou' },
        { label: '深圳', value: 'shenzhen' },
        { label: '杭州', value: 'hangzhou' },
      ],
    },
  },
  {
    fieldName: 'hobbies',
    label: '爱好',
    component: 'CheckboxGroup',
    componentProps: {
      options: [
        { label: '阅读', value: 'reading' },
        { label: '运动', value: 'sports' },
        { label: '音乐', value: 'music' },
        { label: '旅游', value: 'travel' },
        { label: '摄影', value: 'photography' },
      ],
    },
  },
  {
    fieldName: 'education',
    label: '学历',
    component: 'Select',
    componentProps: {
      placeholder: '请选择学历',
      options: [
        { label: '高中及以下', value: 'high_school' },
        { label: '大专', value: 'college' },
        { label: '本科', value: 'bachelor' },
        { label: '硕士', value: 'master' },
        { label: '博士', value: 'doctor' },
      ],
    },
  },
  {
    fieldName: 'birthday',
    label: '出生日期',
    component: 'DatePicker',
    componentProps: {
      placeholder: '请选择出生日期',
      style: { width: '100%' },
    },
  },
  {
    fieldName: 'salary',
    label: '期望薪资',
    component: 'InputNumber',
    componentProps: {
      placeholder: '请输入期望薪资',
      min: 0,
      style: { width: '100%' },
      prefix: '¥',
    },
  },
  {
    fieldName: 'introduction',
    label: '个人简介',
    component: 'Textarea',
    componentProps: {
      placeholder: '请输入个人简介',
      rows: 4,
    },
  },
  {
    fieldName: 'website',
    label: '个人网站',
    component: 'Input',
    componentProps: {
      placeholder: '请输入个人网站地址',
    },
  },
  {
    fieldName: 'company',
    label: '公司名称',
    component: 'Input',
    componentProps: {
      placeholder: '请输入公司名称',
    },
  },
  {
    fieldName: 'position',
    label: '职位',
    component: 'Input',
    componentProps: {
      placeholder: '请输入职位名称',
    },
  },
];
