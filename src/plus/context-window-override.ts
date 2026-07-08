import type { HudConfig } from '../config.js';
import type { StdinData } from '../types.js';

export function resolveContextWindowSizeOverride(
  config?: Pick<HudConfig, 'display'>,
  env: NodeJS.ProcessEnv = process.env,
): number | null {
  const envSize = parsePositiveInteger(env.CLAUDE_HUD_CONTEXT_WINDOW_SIZE);
  if (envSize !== null) {
    return envSize;
  }

  return parsePositiveInteger(config?.display.contextWindowSizeOverride);
}

export function applyContextWindowSizeOverride(
  stdin: StdinData,
  config?: Pick<HudConfig, 'display'>,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const overrideSize = resolveContextWindowSizeOverride(config, env);
  if (overrideSize === null) {
    return;
  }

  applyContextWindowSize(stdin, overrideSize);
}

export function applyContextWindowSize(stdin: StdinData, overrideSize: number): void {
  const contextWindow = stdin.context_window;
  if (!contextWindow || !Number.isFinite(overrideSize) || overrideSize <= 0) {
    return;
  }

  contextWindow.context_window_size = Math.floor(overrideSize);
  const usage = contextWindow.current_usage;
  if (!usage) {
    return;
  }

  const total =
    (usage.input_tokens ?? 0) +
    (usage.cache_creation_input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0);
  const usedPercentage = Math.min(100, Math.max(0, Math.round((total / contextWindow.context_window_size) * 100)));
  contextWindow.used_percentage = usedPercentage;
  contextWindow.remaining_percentage = Math.max(0, 100 - usedPercentage);
}

function parsePositiveInteger(value: unknown): number | null {
  if (value == null || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
