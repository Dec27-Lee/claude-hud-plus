import type { CommandSchema } from './types.js';

export const COMMAND_REGISTRY = {
  setup: { label: '安装 statusLine', path: 'commands/setup.md', command: '/claude-hud-plus:setup', requiresConfirm: true },
  configure: { label: '对话式配置', path: 'commands/configure.md', command: '/claude-hud-plus:configure', requiresConfirm: true },
  ui: { label: '打开配置页面', path: 'commands/ui.md', command: '/claude-hud-plus:ui', requiresConfirm: true },
} as const satisfies Record<string, CommandSchema>;

export type CommandName = keyof typeof COMMAND_REGISTRY;
