import type { HudConfig } from '../../config.js';
export type JsonObject = Record<string, unknown>;
export interface ApiErrorBody {
    error: string;
    details?: unknown;
}
export interface RawConfigState {
    exists: boolean;
    path: string;
    jsonText: string;
    parseError: string | null;
    rawObject: JsonObject | null;
}
export interface ConfigDiagnostics {
    errors: string[];
    warnings: string[];
}
export interface EffectiveConfigState {
    config: HudConfig;
    diagnostics: ConfigDiagnostics;
}
export interface JsonDiffResult {
    hash: string;
    changed: boolean;
    diff: string[];
    semantic: string[];
    beforeText: string;
    afterText: string;
}
export type PreviewTheme = 'dark' | 'light';
export interface ConfigPreviewRequest {
    config?: unknown;
    terminalWidth?: number | null;
    previewTheme?: PreviewTheme;
}
export interface ConfigPreviewResult {
    lines: string[];
    text: string;
    plainText: string;
    html: string;
    width: number | null;
    warnings: string[];
}
export interface BackupEntry {
    name: string;
    path: string;
    kind: string;
    createdAt: string;
    size: number;
}
//# sourceMappingURL=api-types.d.ts.map