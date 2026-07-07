export function formatModelDisplay(model, ctx, options = {}) {
    let effortSuffix = '';
    if (ctx.effortLevel && ctx.effortSymbol) {
        effortSuffix = ` ${ctx.effortSymbol} ${ctx.effortLevel}`;
    }
    else if (ctx.effortLevel) {
        effortSuffix = ` ${ctx.effortLevel}`;
    }
    const display = ctx.config?.display;
    const manualProvider = display?.providerName?.trim() || null;
    const autoProvider = options.autoProvider ?? null;
    if (display?.showProvider) {
        const provider = options.allowManualProvider === false
            ? autoProvider
            : manualProvider ?? autoProvider;
        const core = `${model}${effortSuffix}`;
        return provider ? `${provider} | ${core}` : core;
    }
    return autoProvider ? `${model} | ${autoProvider}${effortSuffix}` : `${model}${effortSuffix}`;
}
//# sourceMappingURL=model-display.js.map