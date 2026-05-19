import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { getHudPluginDir } from '../../claude-config-dir.js';
import type { BackupEntry } from '../shared/api-types.js';
import { atomicWriteFile, ensureParentDir } from '../security/safe-write.js';

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export function getBackupDir(kind: string): string {
  return path.join(getHudPluginDir(os.homedir()), 'backups', kind);
}

export function createBackup(kind: string, sourcePath: string): BackupEntry | null {
  if (!fs.existsSync(sourcePath)) {
    return null;
  }
  const backupDir = getBackupDir(kind);
  const name = `${path.basename(sourcePath)}.${timestamp()}.bak`;
  const backupPath = path.join(backupDir, name);
  ensureParentDir(backupPath);
  fs.copyFileSync(sourcePath, backupPath);
  const stat = fs.statSync(backupPath);
  return { name, path: backupPath, kind, createdAt: stat.mtime.toISOString(), size: stat.size };
}

export function listBackups(kind?: string): BackupEntry[] {
  const root = kind ? getBackupDir(kind) : path.join(getHudPluginDir(os.homedir()), 'backups');
  if (!fs.existsSync(root)) {
    return [];
  }

  const entries: BackupEntry[] = [];
  const kinds = kind ? [kind] : fs.readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
  for (const currentKind of kinds) {
    const dir = getBackupDir(currentKind);
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) {
        continue;
      }
      const backupPath = path.join(dir, entry.name);
      const stat = fs.statSync(backupPath);
      entries.push({ name: entry.name, path: backupPath, kind: currentKind, createdAt: stat.mtime.toISOString(), size: stat.size });
    }
  }
  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function restoreBackup(backupPath: string, targetPath: string): BackupEntry {
  const resolvedBackup = path.resolve(backupPath);
  const backupRoot = path.resolve(path.join(getHudPluginDir(os.homedir()), 'backups'));
  if (!resolvedBackup.startsWith(backupRoot + path.sep)) {
    throw new Error('Backup path is outside the backup directory.');
  }
  if (!fs.existsSync(resolvedBackup)) {
    throw new Error('Backup does not exist.');
  }
  const beforeRestore = createBackup('restore-before', targetPath);
  atomicWriteFile(targetPath, fs.readFileSync(resolvedBackup, 'utf8'));
  if (beforeRestore) {
    return beforeRestore;
  }
  const stat = fs.statSync(resolvedBackup);
  return { name: path.basename(resolvedBackup), path: resolvedBackup, kind: 'restore', createdAt: stat.mtime.toISOString(), size: stat.size };
}
