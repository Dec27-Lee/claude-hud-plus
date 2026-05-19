import type { BackupEntry } from '../shared/api-types.js';
export declare function getBackupDir(kind: string): string;
export declare function createBackup(kind: string, sourcePath: string): BackupEntry | null;
export declare function listBackups(kind?: string): BackupEntry[];
export declare function restoreBackup(backupPath: string, targetPath: string): BackupEntry;
//# sourceMappingURL=backup-service.d.ts.map