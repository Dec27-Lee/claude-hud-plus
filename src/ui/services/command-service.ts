import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMAND_REGISTRY } from '../schema/index.js';
import type { CommandName } from '../schema/command-items.js';
import { createBackup } from './backup-service.js';
import { atomicWriteFile } from '../security/safe-write.js';

function packageRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
}

function commandPath(name: CommandName): string {
  return path.join(packageRoot(), COMMAND_REGISTRY[name].path);
}

const DEFAULT_COMMAND_CONTENT = Object.fromEntries(
  (Object.keys(COMMAND_REGISTRY) as CommandName[]).map(name => {
    const filePath = commandPath(name);
    return [name, fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''];
  }),
) as Record<CommandName, string>;

export function listCommands(): Array<{ name: CommandName; label: string; command: string; path: string; exists: boolean }> {
  return (Object.keys(COMMAND_REGISTRY) as CommandName[]).map(name => {
    const filePath = commandPath(name);
    return { name, label: COMMAND_REGISTRY[name].label, command: COMMAND_REGISTRY[name].command, path: filePath, exists: fs.existsSync(filePath) };
  });
}

export function readCommand(name: CommandName): { name: CommandName; path: string; content: string; exists: boolean } {
  const filePath = commandPath(name);
  return { name, path: filePath, content: fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '', exists: fs.existsSync(filePath) };
}

export function saveCommand(name: CommandName, content: string, confirm: boolean): { path: string; backup: ReturnType<typeof createBackup> } {
  if (!confirm) {
    throw new Error('保存 command 需要 confirm=true。');
  }
  const filePath = commandPath(name);
  const backup = createBackup('commands', filePath);
  atomicWriteFile(filePath, content.endsWith('\n') ? content : `${content}\n`);
  return { path: filePath, backup };
}

export function commandDiff(name: CommandName, draft: string): string[] {
  const current = readCommand(name).content.split('\n');
  const next = draft.split('\n');
  const currentSet = new Set(current);
  const nextSet = new Set(next);
  return [
    ...current.filter(line => !nextSet.has(line)).map(line => `- ${line}`),
    ...next.filter(line => !currentSet.has(line)).map(line => `+ ${line}`),
  ];
}

export function restoreDefaultCommand(name: CommandName, confirm: boolean): { path: string; backup: ReturnType<typeof createBackup> } {
  if (!confirm) {
    throw new Error('恢复 command 默认内容需要 confirm=true。');
  }
  const content = DEFAULT_COMMAND_CONTENT[name];
  if (!content) {
    throw new Error(`没有可恢复的默认 command: ${name}`);
  }
  return saveCommand(name, content, true);
}
