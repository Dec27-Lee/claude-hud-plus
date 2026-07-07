import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { createHash } from 'node:crypto';
import { getHudPluginDir } from './claude-config-dir.js';
import { createDebug } from './debug.js';
import { writePrivateFile } from './utils/private-cache.js';
const debug = createDebug('speed-tracker');
const SPEED_WINDOW_MS = 2000;
// Status lines can re-render many times per second while tokens stream.
// Computing a rate from sub-500ms windows amplifies noise and produces
// spurious multi-thousand tok/s readings (see #481). Require at least
// half a second of elapsed time before reporting a speed.
const MIN_DELTA_MS = 500;
const CACHE_DIRNAME = 'speed-cache';
const LEGACY_CACHE_FILENAME = '.speed-cache.json';
// Fallback: approximate bytes-per-token ratio for transcript file growth.
const BYTES_PER_TOKEN = 4;
const defaultDeps = {
    homeDir: () => os.homedir(),
    now: () => Date.now(),
};
// Scope the cache by a sha256 of the resolved transcript path so that
// concurrent Claude Code sessions never share or overwrite each other's
// cached output-token counters. Sharing the cache across sessions
// produced bogus speed readings on idle terminals whenever another
// terminal was actively streaming (see #495).
function getCachePath(homeDir, transcriptPath) {
    const hash = createHash('sha256').update(path.resolve(transcriptPath)).digest('hex');
    return path.join(getHudPluginDir(homeDir), CACHE_DIRNAME, `${hash}.json`);
}
function getFileSizeCachePath(homeDir, transcriptPath) {
    return `${getCachePath(homeDir, transcriptPath)}.fs`;
}
function readCache(homeDir, transcriptPath) {
    try {
        const cachePath = getCachePath(homeDir, transcriptPath);
        if (!fs.existsSync(cachePath))
            return null;
        const content = fs.readFileSync(cachePath, 'utf8');
        const parsed = JSON.parse(content);
        if (typeof parsed.outputTokens !== 'number' || typeof parsed.timestamp !== 'number') {
            return null;
        }
        return parsed;
    }
    catch (err) {
        debug('Failed to read speed cache:', err instanceof Error ? err.message : err);
        return null;
    }
}
function writeCache(homeDir, transcriptPath, cache) {
    try {
        writePrivateFile(getCachePath(homeDir, transcriptPath), JSON.stringify(cache));
    }
    catch (err) {
        debug('Failed to write speed cache:', err instanceof Error ? err.message : err);
    }
}
function readFileSizeCache(homeDir, transcriptPath) {
    try {
        const cachePath = getFileSizeCachePath(homeDir, transcriptPath);
        if (!fs.existsSync(cachePath))
            return null;
        const content = fs.readFileSync(cachePath, 'utf8');
        const parsed = JSON.parse(content);
        if (typeof parsed.fileSize !== 'number' || typeof parsed.timestamp !== 'number') {
            return null;
        }
        return parsed;
    }
    catch (err) {
        debug('Failed to read speed fallback cache:', err instanceof Error ? err.message : err);
        return null;
    }
}
function writeFileSizeCache(homeDir, transcriptPath, cache) {
    try {
        writePrivateFile(getFileSizeCachePath(homeDir, transcriptPath), JSON.stringify(cache));
    }
    catch (err) {
        debug('Failed to write speed fallback cache:', err instanceof Error ? err.message : err);
    }
}
// Remove the pre-0.x global cache file once, if present. It has no owner
// session so leaving it around only wastes disk.
function removeLegacyCache(homeDir) {
    try {
        const legacyPath = path.join(getHudPluginDir(homeDir), LEGACY_CACHE_FILENAME);
        if (fs.existsSync(legacyPath)) {
            fs.unlinkSync(legacyPath);
        }
    }
    catch (err) {
        debug('Failed to remove legacy speed cache:', err instanceof Error ? err.message : err);
    }
}
function getTranscriptFileSize(transcriptPath) {
    try {
        const stat = fs.statSync(transcriptPath);
        return stat.isFile() ? stat.size : null;
    }
    catch (err) {
        debug('Failed to stat transcript for speed fallback:', err instanceof Error ? err.message : err);
        return null;
    }
}
function getTranscriptGrowthSpeed(transcriptPath, homeDir, now) {
    const fileSize = getTranscriptFileSize(transcriptPath);
    if (fileSize === null) {
        return null;
    }
    const previous = readFileSizeCache(homeDir, transcriptPath);
    if (!previous) {
        writeFileSizeCache(homeDir, transcriptPath, { fileSize, timestamp: now });
        return null;
    }
    if (fileSize < previous.fileSize) {
        writeFileSizeCache(homeDir, transcriptPath, { fileSize, timestamp: now });
        return null;
    }
    const deltaBytes = fileSize - previous.fileSize;
    const deltaMs = now - previous.timestamp;
    if (deltaMs > SPEED_WINDOW_MS) {
        writeFileSizeCache(homeDir, transcriptPath, { fileSize, timestamp: now });
        return null;
    }
    if (deltaBytes <= 0) {
        writeFileSizeCache(homeDir, transcriptPath, { fileSize, timestamp: now });
        return null;
    }
    if (deltaMs < MIN_DELTA_MS) {
        return null;
    }
    const deltaTokens = deltaBytes / BYTES_PER_TOKEN;
    const speed = deltaTokens / (deltaMs / 1000);
    writeFileSizeCache(homeDir, transcriptPath, { fileSize, timestamp: now });
    return speed;
}
export function getOutputSpeed(stdin, overrides = {}) {
    const transcriptPath = stdin.transcript_path?.trim();
    if (!transcriptPath) {
        // Without a stable session key we cannot safely isolate cache entries
        // across concurrent Claude Code sessions, so skip speed tracking.
        return null;
    }
    const deps = { ...defaultDeps, ...overrides };
    const now = deps.now();
    const homeDir = deps.homeDir();
    removeLegacyCache(homeDir);
    const outputTokens = stdin.context_window?.current_usage?.output_tokens;
    if (typeof outputTokens !== 'number' || !Number.isFinite(outputTokens)) {
        return getTranscriptGrowthSpeed(transcriptPath, homeDir, now);
    }
    const previous = readCache(homeDir, transcriptPath);
    if (!previous) {
        writeCache(homeDir, transcriptPath, { outputTokens, timestamp: now });
        if (outputTokens === 0) {
            return getTranscriptGrowthSpeed(transcriptPath, homeDir, now);
        }
        return null;
    }
    if (outputTokens < previous.outputTokens) {
        writeCache(homeDir, transcriptPath, { outputTokens, timestamp: now });
        return null;
    }
    const deltaTokens = outputTokens - previous.outputTokens;
    const deltaMs = now - previous.timestamp;
    if (deltaMs > SPEED_WINDOW_MS) {
        writeCache(homeDir, transcriptPath, { outputTokens, timestamp: now });
        return null;
    }
    if (deltaTokens <= 0) {
        writeCache(homeDir, transcriptPath, { outputTokens, timestamp: now });
        if (outputTokens === 0) {
            return getTranscriptGrowthSpeed(transcriptPath, homeDir, now);
        }
        return null;
    }
    if (deltaMs < MIN_DELTA_MS) {
        return null;
    }
    const speed = deltaTokens / (deltaMs / 1000);
    writeCache(homeDir, transcriptPath, { outputTokens, timestamp: now });
    return speed;
}
//# sourceMappingURL=speed-tracker.js.map