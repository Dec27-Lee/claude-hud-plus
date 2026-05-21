import type { HudConfig } from '../../config.js';
import type { RenderContext, StdinData, TranscriptData } from '../../types.js';
import type { ConfigPreviewRequest, ConfigPreviewResult } from '../shared/api-types.js';
export declare function createPreviewContext(config: HudConfig, overrides?: {
    stdin?: Partial<StdinData>;
    transcript?: Partial<TranscriptData>;
}): RenderContext;
export declare function renderPreview(input: ConfigPreviewRequest & {
    stdin?: Partial<StdinData>;
    transcript?: Partial<TranscriptData>;
}): ConfigPreviewResult;
//# sourceMappingURL=preview-service.d.ts.map