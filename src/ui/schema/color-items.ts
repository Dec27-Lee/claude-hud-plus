import type { ConfigFieldSchema } from './types.js';

type ColorFieldDefinition = {
  key: string;
  label: string;
  group: string;
  description: string;
  advanced?: boolean;
};

const colorFields: ColorFieldDefinition[] = [
  {
    key: 'labelTitle',
    label: '标签标题色',
    group: '标签与数值',
    description: '影响各类标签标题，例如 Usage、Weekly、Prompt Cache、Session Started、Last Reply、Added Dirs、Tokens、RAM 等标题文字。',
  },
  {
    key: 'labelValue',
    label: '标签数值色',
    group: '标签与数值',
    description: '影响标签后的辅助值，例如 token 明细、任务进度、工具次数、Agent 模型/耗时、重置时间等。',
  },
  {
    key: 'model',
    label: '模型信息色',
    group: '组件类别颜色',
    description: '影响模型组件，包括模型名、路由后模型状态和 effort 信息。',
  },
  {
    key: 'project',
    label: '项目路径色',
    group: '组件类别颜色',
    description: '影响项目名/项目路径组件。',
  },
  {
    key: 'git',
    label: 'Git 普通色',
    group: '组件类别颜色',
    description: '影响 Git 包裹符和普通 Git 状态文本。',
  },
  {
    key: 'gitBranch',
    label: 'Git 分支色',
    group: '组件类别颜色',
    description: '影响 Git 分支名以及普通 ahead/behind 数字。',
  },
  {
    key: 'context',
    label: '上下文色',
    group: '组件类别颜色',
    description: '影响上下文进度条、上下文百分比，以及正常状态下的 Prompt Cache 倒计时。',
  },
  {
    key: 'usage',
    label: '用量色',
    group: '组件类别颜色',
    description: '影响 5 小时/7 天用量、内存进度等正常状态的进度色。',
  },
  {
    key: 'custom',
    label: '自定义文本色',
    group: '组件类别颜色',
    description: '影响自定义文本组件 customLine。',
  },
  {
    key: 'warning',
    label: '警告色',
    group: '状态颜色',
    description: '影响上下文、Git ahead、CCR/路由状态、Prompt Cache 等警告状态。',
  },
  {
    key: 'usageWarning',
    label: '用量警告色',
    group: '状态颜色',
    description: '影响用量/内存达到警告区间时的颜色。',
  },
  {
    key: 'critical',
    label: '危险色',
    group: '状态颜色',
    description: '影响上下文、用量、Git ahead 等达到危险阈值时的颜色。',
  },
];

export const COLOR_FIELD_REGISTRY: ConfigFieldSchema[] = [
  ...colorFields.map(field => ({
    key: `colors.${field.key}`,
    label: field.label,
    description: field.description,
    configPath: `colors.${field.key}`,
    group: field.group,
    ui: 'color' as const,
    advanced: field.advanced,
  })),
  {
    key: 'colors.barFilled',
    label: '进度条填充字符',
    description: '组件进度条的已填充字符；当前作为 Context、Usage、Memory 的默认共用值。',
    configPath: 'colors.barFilled',
    group: '组件进度条',
    ui: 'text',
  },
  {
    key: 'colors.barEmpty',
    label: '进度条空白字符',
    description: '组件进度条的未填充字符；当前作为 Context、Usage、Memory 的默认共用值。',
    configPath: 'colors.barEmpty',
    group: '组件进度条',
    ui: 'text',
  },
  {
    key: 'colors.contextBands',
    label: 'Context 分段色带',
    description: 'Context 组件按上下文百分比分段覆盖颜色。',
    configPath: 'colors.contextBands',
    group: 'Context 组件',
    ui: 'json',
    advanced: true,
  },
  {
    key: 'colors.usageBands',
    label: 'Usage / Memory 分段色带',
    description: 'Usage 和 Memory 组件按用量或内存百分比分段覆盖颜色。',
    configPath: 'colors.usageBands',
    group: 'Usage / Memory 组件',
    ui: 'json',
    advanced: true,
  },
];
