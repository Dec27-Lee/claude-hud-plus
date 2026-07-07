import type { RenderContext } from '../types.js';
import { sanitizeDisplayText } from '../utils/sanitize.js';

function cleanProviderLabel(value: string | null | undefined): string | null {
  const sanitized = sanitizeDisplayText(value ?? '').trim();
  return sanitized || null;
}

function cleanEffortLabel(value: string | null | undefined): string | null {
  const sanitized = sanitizeDisplayText(value ?? '').trim();
  return sanitized || null;
}

function formatEffortBadge(ctx: RenderContext): string {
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

export function formatModelDisplay(
  model: string,
  ctx: RenderContext,
  options: { autoProvider?: string | null; allowManualProvider?: boolean } = {},
): string {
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
