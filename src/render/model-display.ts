import type { RenderContext } from '../types.js';
import { sanitizeDisplayText } from '../utils/sanitize.js';

function cleanProviderLabel(value: string | null | undefined): string | null {
  const sanitized = sanitizeDisplayText(value ?? '').trim();
  return sanitized || null;
}

export function formatModelDisplay(
  model: string,
  ctx: RenderContext,
  options: { autoProvider?: string | null; allowManualProvider?: boolean } = {},
): string {
  let effortSuffix = '';
  if (ctx.effortLevel && ctx.effortSymbol) {
    effortSuffix = ` ${ctx.effortSymbol} ${ctx.effortLevel}`;
  } else if (ctx.effortLevel) {
    effortSuffix = ` ${ctx.effortLevel}`;
  }

  const display = ctx.config?.display;
  const manualProvider = cleanProviderLabel(display?.providerName);
  const autoProvider = cleanProviderLabel(options.autoProvider);

  if (display?.showProvider) {
    const provider = options.allowManualProvider === false
      ? autoProvider
      : manualProvider ?? autoProvider;
    const core = `${model}${effortSuffix}`;
    return provider ? `${provider} | ${core}` : core;
  }

  return autoProvider ? `${model} | ${autoProvider}${effortSuffix}` : `${model}${effortSuffix}`;
}
