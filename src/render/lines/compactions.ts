import type { RenderContext } from '../../types.js';
import { label } from '../colors.js';
import { t } from '../../i18n/index.js';

export function renderCompactionsLine(ctx: RenderContext): string | null {
  if (ctx.config.display.showCompactions !== true) {
    return null;
  }

  const compactions = ctx.transcript.compactionCount ?? 0;
  if (compactions === 0) {
    return null;
  }

  return label(`${t('label.compactions')}: ${compactions}`, ctx.config.colors);
}
