import type { HudRowItem } from '../../config.js';
import type { RowItemSchema } from './types.js';

export const ROW_ITEM_KEYS = [
  'model',
  'contextBar',
  'contextValue',
  'project',
  'git',
  'addedDirs',
  'sessionTokens',
  'usage',
  'promptCache',
  'memory',
  'environment',
  'tools',
  'agents',
  'todos',
  'activity',
  'sessionTime',
  'compactions',
  'customLine',
] as const satisfies readonly HudRowItem[];

export const ROW_ITEM_REGISTRY = {
  model: { label: '模型名', group: 'core', configPath: 'display.showModel', previewKind: 'part' },
  contextBar: { label: '上下文进度条', group: 'core', configPath: 'display.showContextBar', previewKind: 'part' },
  contextValue: { label: '上下文数值', group: 'core', configPath: 'display.contextValue', previewKind: 'part' },
  project: { label: '项目名', group: 'project', configPath: 'display.showProject', previewKind: 'part' },
  git: { label: 'Git 状态', group: 'project', configPath: 'gitStatus', previewKind: 'part' },
  addedDirs: { label: '额外工作目录', group: 'project', configPath: 'display.showAddedDirs', previewKind: 'part' },
  sessionTokens: { label: '会话 Token', group: 'tokens', configPath: 'display.showSessionTokens', previewKind: 'line' },
  usage: { label: '使用率', group: 'resource', configPath: 'display.showUsage', previewKind: 'line' },
  promptCache: { label: '提示缓存', group: 'resource', configPath: 'display.showPromptCache', previewKind: 'line' },
  memory: { label: '内存', group: 'resource', configPath: 'display.showMemoryUsage', previewKind: 'line' },
  environment: { label: '环境告警', group: 'resource', configPath: 'display.environmentThreshold', previewKind: 'line' },
  tools: { label: '工具活动', group: 'activity', configPath: 'display.showTools', previewKind: 'line' },
  agents: { label: 'Agent 状态', group: 'activity', configPath: 'display.showAgents', previewKind: 'part' },
  todos: { label: '待办进度', group: 'activity', configPath: 'display.showTodos', previewKind: 'line' },
  activity: { label: '活动组合行', group: 'activity', configPath: 'activityLine', previewKind: 'line' },
  sessionTime: { label: '会话时间', group: 'time', configPath: 'display.showSessionStartDate/display.showLastResponseAt', previewKind: 'line' },
  compactions: { label: '压缩次数', group: 'time', configPath: 'display.showCompactions', previewKind: 'line' },
  customLine: { label: '自定义短语', group: 'custom', configPath: 'display.customLine', previewKind: 'line' },
} as const satisfies Record<HudRowItem, RowItemSchema>;
