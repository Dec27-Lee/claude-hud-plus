import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { getClaudeConfigDir } from '../../claude-config-dir.js';
import { createBackup } from './backup-service.js';
import { atomicWriteFile } from '../security/safe-write.js';

export function getSettingsPath(): string {
  return path.join(getClaudeConfigDir(os.homedir()), 'settings.json');
}

function readSettingsObject(): Record<string, unknown> {
  const settingsPath = getSettingsPath();
  if (!fs.existsSync(settingsPath)) {
    return {};
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function getStatusLineState(): { path: string; exists: boolean; configured: boolean; command: string | null; diagnostics: string[] } {
  const settingsPath = getSettingsPath();
  const settings = readSettingsObject();
  const statusLine = settings.statusLine as Record<string, unknown> | undefined;
  const command = typeof statusLine?.command === 'string' ? statusLine.command : null;
  const diagnostics: string[] = [];
  if (!command) {
    diagnostics.push('settings.json 中缺少 statusLine.command。');
  } else if (!command.includes('claude-hud-plus')) {
    diagnostics.push('statusLine.command 不是 claude-hud-plus。');
  }
  return { path: settingsPath, exists: fs.existsSync(settingsPath), configured: diagnostics.length === 0, command, diagnostics };
}

export function planStatusLineCommand(command: string): { path: string; before: Record<string, unknown>; after: Record<string, unknown> } {
  const before = readSettingsObject();
  const after = { ...before, statusLine: { type: 'command', command } };
  return { path: getSettingsPath(), before, after };
}

export function saveStatusLineCommand(command: string, confirm: boolean): { path: string; backup: ReturnType<typeof createBackup> } {
  if (!confirm) {
    throw new Error('保存 statusLine 需要 confirm=true。');
  }
  const plan = planStatusLineCommand(command);
  const backup = createBackup('settings', plan.path);
  atomicWriteFile(plan.path, `${JSON.stringify(plan.after, null, 2)}\n`);
  return { path: plan.path, backup };
}
