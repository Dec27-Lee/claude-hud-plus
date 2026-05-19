import { createBackup } from './backup-service.js';
export declare function getSettingsPath(): string;
export declare function getStatusLineState(): {
    path: string;
    exists: boolean;
    configured: boolean;
    command: string | null;
    diagnostics: string[];
};
export declare function planStatusLineCommand(command: string): {
    path: string;
    before: Record<string, unknown>;
    after: Record<string, unknown>;
};
export declare function saveStatusLineCommand(command: string, confirm: boolean): {
    path: string;
    backup: ReturnType<typeof createBackup>;
};
//# sourceMappingURL=statusline-service.d.ts.map