import { sanitizeDisplayText } from '../utils/sanitize.js';
function cleanProviderLabel(value) {
    const sanitized = sanitizeDisplayText(value ?? '').trim();
    return sanitized || null;
}
function cleanEffortLabel(value) {
    const sanitized = sanitizeDisplayText(value ?? '').trim();
    return sanitized || null;
}
function formatEffortBadge(ctx) {
    if (ctx.config?.display?.showEffortLevel === false) {
        return '';
    }
    const level = cleanEffortLabel(ctx.effortLevel);
    if (!level) {
        return '';
    }
    const symbol = cleanEffortLabel(ctx.effortSymbol);
    return symbol ? ` ${symbol} ${level}` : ` ${level}`;
}
export function formatModelDisplay(model, ctx, options = {}) {
    const effortBadge = formatEffortBadge(ctx);
    const display = ctx.config?.display;
    const manualProvider = cleanProviderLabel(display?.providerName);
    const autoProvider = cleanProviderLabel(options.autoProvider);
    const core = `${model}${effortBadge}`;
    if (display?.showProvider) {
        const provider = options.allowManualProvider === false
            ? autoProvider
            : manualProvider ?? autoProvider;
        return provider ? `${provider} | ${core}` : core;
    }
    return autoProvider ? `${core} | ${autoProvider}` : core;
}
//# sourceMappingURL=model-display.js.map