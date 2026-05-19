import type { HudConfig } from '../../config.js';
import { createBackup } from './backup-service.js';
import type { EffectiveConfigState, JsonDiffResult, RawConfigState } from '../shared/api-types.js';
export declare function formatJson(value: unknown): string;
export declare function readRawConfig(): RawConfigState;
export declare function getEffectiveConfig(raw?: unknown): EffectiveConfigState;
export declare function validateConfigDraft(draft: unknown): EffectiveConfigState;
export declare function createConfigDiff(before: unknown, after: unknown): JsonDiffResult;
export interface SaveConfigDraftInput {
    draft: unknown;
    confirm?: boolean;
    expectedDiffHash?: string;
}
export declare function saveConfigDraft(input: SaveConfigDraftInput): {
    effective: HudConfig;
    diff: JsonDiffResult;
    backup: ReturnType<typeof createBackup>;
};
export declare function resetConfig(confirm: boolean): {
    effective: HudConfig;
    diff: JsonDiffResult;
    backup: ReturnType<typeof createBackup>;
};
export declare const configBackups: {
    create: () => import("../shared/api-types.js").BackupEntry | null;
    list: () => import("../shared/api-types.js").BackupEntry[];
    restore: (backupPath: string) => import("../shared/api-types.js").BackupEntry;
};
//# sourceMappingURL=config-service.d.ts.map