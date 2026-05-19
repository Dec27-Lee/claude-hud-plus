import type { CommandName } from '../schema/command-items.js';
import { createBackup } from './backup-service.js';
export declare function listCommands(): Array<{
    name: CommandName;
    label: string;
    command: string;
    path: string;
    exists: boolean;
}>;
export declare function readCommand(name: CommandName): {
    name: CommandName;
    path: string;
    content: string;
    exists: boolean;
};
export declare function saveCommand(name: CommandName, content: string, confirm: boolean): {
    path: string;
    backup: ReturnType<typeof createBackup>;
};
export declare function commandDiff(name: CommandName, draft: string): string[];
export declare function restoreDefaultCommand(name: CommandName, confirm: boolean): {
    path: string;
    backup: ReturnType<typeof createBackup>;
};
//# sourceMappingURL=command-service.d.ts.map