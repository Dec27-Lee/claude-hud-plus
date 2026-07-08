import type { HudConfig } from '../config.js';
import type { StdinData } from '../types.js';
export declare function resolveContextWindowSizeOverride(config?: Pick<HudConfig, 'display'>, env?: NodeJS.ProcessEnv): number | null;
export declare function applyContextWindowSizeOverride(stdin: StdinData, config?: Pick<HudConfig, 'display'>, env?: NodeJS.ProcessEnv): void;
export declare function applyContextWindowSize(stdin: StdinData, overrideSize: number): void;
//# sourceMappingURL=context-window-override.d.ts.map