import type { ConfigFieldSchema } from './types.js';

const colorKeys = [
  'context',
  'usage',
  'warning',
  'usageWarning',
  'critical',
  'model',
  'project',
  'git',
  'gitBranch',
  'label',
  'custom',
] as const;

export const COLOR_FIELD_REGISTRY: ConfigFieldSchema[] = [
  ...colorKeys.map(key => ({
    key: `colors.${key}`,
    label: `颜色：${key}`,
    configPath: `colors.${key}`,
    group: 'colors',
    ui: 'color' as const,
  })),
  { key: 'colors.barFilled', label: '进度条填充字符', configPath: 'colors.barFilled', group: 'bars', ui: 'text' },
  { key: 'colors.barEmpty', label: '进度条空白字符', configPath: 'colors.barEmpty', group: 'bars', ui: 'text' },
  { key: 'colors.contextBands', label: '上下文颜色分段', configPath: 'colors.contextBands', group: 'bands', ui: 'json', advanced: true },
  { key: 'colors.usageBands', label: '用量颜色分段', configPath: 'colors.usageBands', group: 'bands', ui: 'json', advanced: true },
];
