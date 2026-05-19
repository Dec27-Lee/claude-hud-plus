import type { ConfigFieldSchema } from './types.js';

export const GIT_FIELD_REGISTRY: ConfigFieldSchema[] = [
  { key: 'gitStatus.enabled', label: '启用 Git 状态', configPath: 'gitStatus.enabled', group: 'git', ui: 'switch' },
  { key: 'gitStatus.showDirty', label: '显示 dirty 标记', configPath: 'gitStatus.showDirty', group: 'git', ui: 'switch' },
  { key: 'gitStatus.showAheadBehind', label: '显示 ahead/behind', configPath: 'gitStatus.showAheadBehind', group: 'git', ui: 'switch' },
  { key: 'gitStatus.showFileStats', label: '显示文件统计', configPath: 'gitStatus.showFileStats', group: 'git', ui: 'switch' },
  { key: 'gitStatus.branchOverflow', label: '分支名溢出', configPath: 'gitStatus.branchOverflow', group: 'git', ui: 'select', options: [{ label: '截断', value: 'truncate' }, { label: '换行', value: 'wrap' }] },
  { key: 'gitStatus.pushWarningThreshold', label: '未推送警告阈值', configPath: 'gitStatus.pushWarningThreshold', group: 'git', ui: 'number', advanced: true },
  { key: 'gitStatus.pushCriticalThreshold', label: '未推送危险阈值', configPath: 'gitStatus.pushCriticalThreshold', group: 'git', ui: 'number', advanced: true },
];
