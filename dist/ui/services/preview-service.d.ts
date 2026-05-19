import type { HudConfig } from '../../config.js';
import type { RenderContext, StdinData, TranscriptData } from '../../types.js';
import type { ConfigPreviewResult } from '../shared/api-types.js';
export declare function createPreviewContext(config: HudConfig, overrides?: {
    stdin?: Partial<StdinData>;
    transcript?: Partial<TranscriptData>;
}): RenderContext;
export declare function renderPreview(input: {
    config?: unknown;
    terminalWidth?: number | null;
    stdin?: Partial<StdinData>;
    transcript?: Partial<TranscriptData>;
}): ConfigPreviewResult;
//# sourceMappingURL=preview-service.d.ts.map