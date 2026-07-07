import * as fs from 'node:fs';
import * as path from 'node:path';
import type { HudConfig } from './config.js';
import { createDebug } from './debug.js';
import type { ExternalUsageSnapshot, UsageData } from './types.js';
import { sanitizeDisplayText } from './utils/sanitize.js';

const debug = createDebug('external-usage');

const MAX_BALANCE_LABEL_LENGTH = 50;
export const EXTERNAL_USAGE_WRITE_THROTTLE_MS = 30_000;

type ExternalUsageWriteWindow = {
  used_percentage: number | null;
  resets_at: string | null;
};

type ExternalUsageWriteSnapshot = Record<string, unknown> & {
  updated_at: string;
  five_hour: ExternalUsageWriteWindow;
  seven_day: ExternalUsageWriteWindow;
  balance_label?: string;
};

type ComparableExternalUsageSnapshot = {
  five_hour: ExternalUsageWriteWindow;
  seven_day: ExternalUsageWriteWindow;
  balance_label?: string;
};

type FileSystemDeps = {
  chmodSync: typeof fs.chmodSync;
  existsSync: typeof fs.existsSync;
  readFileSync: typeof fs.readFileSync;
  renameSync: typeof fs.renameSync;
  rmSync: typeof fs.rmSync;
  statSync: typeof fs.statSync;
  writeFileSync: typeof fs.writeFileSync;
};

const fsDeps: FileSystemDeps = {
  chmodSync: fs.chmodSync,
  existsSync: fs.existsSync,
  readFileSync: fs.readFileSync,
  renameSync: fs.renameSync,
  rmSync: fs.rmSync,
  statSync: fs.statSync,
  writeFileSync: fs.writeFileSync,
};

function parseUsagePercent(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(Math.min(100, Math.max(0, value)));
}

function sanitizeBalanceLabel(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const sanitized = sanitizeDisplayText(value).trim();

  if (!sanitized) {
    return null;
  }

  if (sanitized.length <= MAX_BALANCE_LABEL_LENGTH) {
    return sanitized;
  }

  return `${sanitized.slice(0, MAX_BALANCE_LABEL_LENGTH - 3)}...`;
}

function parseDateValue(value: unknown): Date | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) {
      return null;
    }
    const millis = value > 1e12 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function parseUpdatedAt(value: unknown): number | null {
  const date = parseDateValue(value);
  return date ? date.getTime() : null;
}

function snapshotFromUsage(usage: UsageData, now: number): ExternalUsageWriteSnapshot {
  const snapshot: ExternalUsageWriteSnapshot = {
    updated_at: new Date(now).toISOString(),
    five_hour: {
      used_percentage: usage.fiveHour,
      resets_at: usage.fiveHourResetAt?.toISOString() ?? null,
    },
    seven_day: {
      used_percentage: usage.sevenDay,
      resets_at: usage.sevenDayResetAt?.toISOString() ?? null,
    },
  };

  const balanceLabel = sanitizeBalanceLabel(usage.balanceLabel);
  if (balanceLabel !== null) {
    snapshot.balance_label = balanceLabel;
  }

  return snapshot;
}

function comparableWindow(value: unknown): ExternalUsageWriteWindow | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const keys = Object.keys(value);
  if (!keys.includes('used_percentage') || !keys.includes('resets_at')) {
    return null;
  }

  const window = value as Record<string, unknown>;
  const usedPercentage = parseUsagePercent(window.used_percentage);
  if (window.used_percentage !== null && usedPercentage === null) {
    return null;
  }

  const resetAt = parseDateValue(window.resets_at);
  if (window.resets_at !== null && resetAt === null) {
    return null;
  }

  return {
    used_percentage: usedPercentage,
    resets_at: resetAt?.toISOString() ?? null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function comparableSnapshot(snapshot: unknown): ComparableExternalUsageSnapshot | null {
  if (!isRecord(snapshot)) {
    return null;
  }

  const topLevelKeys = Object.keys(snapshot);
  if (
    !topLevelKeys.includes('updated_at')
    || !topLevelKeys.includes('five_hour')
    || !topLevelKeys.includes('seven_day')
  ) {
    return null;
  }

  if (parseUpdatedAt(snapshot.updated_at) === null) {
    return null;
  }

  const fiveHour = comparableWindow(snapshot.five_hour);
  const sevenDay = comparableWindow(snapshot.seven_day);
  if (fiveHour === null || sevenDay === null) {
    return null;
  }

  const result: ComparableExternalUsageSnapshot = {
    five_hour: fiveHour,
    seven_day: sevenDay,
  };

  const balanceLabel = sanitizeBalanceLabel(snapshot.balance_label);
  if (balanceLabel !== null) {
    result.balance_label = balanceLabel;
  }

  return result;
}

function mergeWindowWithCurrent(
  currentWindowRaw: unknown,
  currentWindow: ExternalUsageWriteWindow,
  nextWindow: ExternalUsageWriteWindow,
): ExternalUsageWriteWindow {
  const merged: ExternalUsageWriteWindow = {
    ...(isRecord(currentWindowRaw) ? currentWindowRaw : {}),
    ...nextWindow,
  };

  if (nextWindow.used_percentage === null && currentWindow.used_percentage !== null) {
    merged.used_percentage = currentWindow.used_percentage;
  }
  if (nextWindow.resets_at === null && currentWindow.resets_at !== null) {
    merged.resets_at = currentWindow.resets_at;
  }

  return merged;
}

function mergeWithCurrentSnapshot(
  snapshotPath: string,
  nextSnapshot: ExternalUsageWriteSnapshot,
  deps: FileSystemDeps,
): ExternalUsageWriteSnapshot {
  try {
    if (!deps.existsSync(snapshotPath)) {
      return nextSnapshot;
    }

    const currentRaw = JSON.parse(deps.readFileSync(snapshotPath, 'utf8') as string) as unknown;
    if (!isRecord(currentRaw)) {
      return nextSnapshot;
    }

    const currentFiveHour = comparableWindow(currentRaw.five_hour);
    const currentSevenDay = comparableWindow(currentRaw.seven_day);
    const currentBalanceLabel = sanitizeBalanceLabel(currentRaw.balance_label);
    const merged: ExternalUsageWriteSnapshot = {
      ...currentRaw,
      ...nextSnapshot,
      five_hour: currentFiveHour
        ? mergeWindowWithCurrent(currentRaw.five_hour, currentFiveHour, nextSnapshot.five_hour)
        : nextSnapshot.five_hour,
      seven_day: currentSevenDay
        ? mergeWindowWithCurrent(currentRaw.seven_day, currentSevenDay, nextSnapshot.seven_day)
        : nextSnapshot.seven_day,
    };

    if (!('balance_label' in nextSnapshot)) {
      if (currentBalanceLabel) {
        merged.balance_label = currentBalanceLabel;
      } else {
        delete merged.balance_label;
      }
    }

    return merged;
  } catch (err) {
    debug('Failed to merge existing snapshot:', err instanceof Error ? err.message : err);
    return nextSnapshot;
  }
}

function shouldWriteSnapshot(
  snapshotPath: string,
  nextSnapshot: ExternalUsageWriteSnapshot,
  now: number,
  deps: FileSystemDeps,
): boolean {
  try {
    if (!deps.existsSync(snapshotPath)) {
      return true;
    }

    const stats = deps.statSync(snapshotPath);
    if (now - stats.mtimeMs > EXTERNAL_USAGE_WRITE_THROTTLE_MS) {
      return true;
    }

    const current = JSON.parse(deps.readFileSync(snapshotPath, 'utf8') as string) as unknown;
    return JSON.stringify(comparableSnapshot(current)) !== JSON.stringify(comparableSnapshot(nextSnapshot));
  } catch (err) {
    debug('Failed to compare snapshot (will write):', err instanceof Error ? err.message : err);
    return true;
  }
}

function resolveSnapshotWritePath(snapshotPath: string): string | null {
  if (!path.isAbsolute(snapshotPath)) {
    return null;
  }

  const parsed = path.parse(snapshotPath);
  if (!parsed.base || parsed.ext.toLowerCase() !== '.json') {
    return null;
  }

  return path.normalize(snapshotPath);
}

function directoryExists(dir: string, deps: FileSystemDeps): boolean {
  try {
    return deps.statSync(dir).isDirectory();
  } catch (err) {
    debug('Directory check failed for %s:', dir, err instanceof Error ? err.message : err);
    return false;
  }
}

export function writeExternalUsageSnapshot(
  config: HudConfig,
  usage: UsageData | null,
  now = Date.now(),
  deps: FileSystemDeps = fsDeps,
): boolean {
  const snapshotPath = resolveSnapshotWritePath(config.display.externalUsageWritePath);
  if (!snapshotPath || !usage) {
    return false;
  }

  const snapshot = mergeWithCurrentSnapshot(snapshotPath, snapshotFromUsage(usage, now), deps);
  const dir = path.dirname(snapshotPath);
  const base = path.basename(snapshotPath);
  const tmpPath = path.join(
    dir,
    `.${base}.${process.pid}.${now}.${Math.random().toString(36).slice(2)}.tmp`,
  );

  try {
    if (!directoryExists(dir, deps)) {
      return false;
    }

    if (!shouldWriteSnapshot(snapshotPath, snapshot, now, deps)) {
      return false;
    }

    deps.writeFileSync(tmpPath, `${JSON.stringify(snapshot, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
    });
    deps.renameSync(tmpPath, snapshotPath);
    try {
      deps.chmodSync(snapshotPath, 0o600);
    } catch {
      // Best-effort: some filesystems do not support POSIX modes.
    }
    return true;
  } catch (err) {
    debug('Failed to write usage snapshot:', err instanceof Error ? err.message : err);
    try {
      deps.rmSync(tmpPath, { force: true });
    } catch (cleanupErr) {
      debug('Failed to clean up temp file:', cleanupErr instanceof Error ? cleanupErr.message : cleanupErr);
    }
    return false;
  }
}

export function getUsageFromExternalSnapshot(
  config: HudConfig,
  now = Date.now(),
): UsageData | null {
  const snapshotPath = config.display.externalUsagePath;
  if (!snapshotPath || !path.isAbsolute(snapshotPath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(snapshotPath, 'utf8');
    const parsed = JSON.parse(raw) as ExternalUsageSnapshot;
    const updatedAt = parseUpdatedAt(parsed.updated_at);
    if (updatedAt === null) {
      return null;
    }

    const freshnessMs = config.display.externalUsageFreshnessMs;
    if (now - updatedAt > freshnessMs) {
      return null;
    }

    const fiveHour = parseUsagePercent(parsed.five_hour?.used_percentage);
    const sevenDay = parseUsagePercent(parsed.seven_day?.used_percentage);
    const balanceLabel = sanitizeBalanceLabel(parsed.balance_label);
    if (fiveHour === null && sevenDay === null && balanceLabel === null) {
      return null;
    }

    const fiveHourResetAt = parseDateValue(parsed.five_hour?.resets_at);
    const sevenDayResetAt = parseDateValue(parsed.seven_day?.resets_at);

    if (parsed.five_hour && parsed.five_hour.resets_at != null && fiveHourResetAt === null) {
      return null;
    }
    if (parsed.seven_day && parsed.seven_day.resets_at != null && sevenDayResetAt === null) {
      return null;
    }

    const usage: UsageData = {
      fiveHour,
      sevenDay,
      fiveHourResetAt,
      sevenDayResetAt,
    };
    if (balanceLabel !== null) {
      usage.balanceLabel = balanceLabel;
    }
    return usage;
  } catch (err) {
    debug('Failed to read external usage snapshot:', err instanceof Error ? err.message : err);
    return null;
  }
}
