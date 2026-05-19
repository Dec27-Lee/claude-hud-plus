import * as fs from 'node:fs';
import * as crypto from 'node:crypto';
import { DEFAULT_CONFIG, getConfigPath, mergeConfig } from '../../config.js';
import { createBackup, listBackups, restoreBackup } from './backup-service.js';
import { atomicWriteFile } from '../security/safe-write.js';
function isJsonObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
export function formatJson(value) {
    return `${JSON.stringify(value, null, 2)}\n`;
}
function parseJsonText(text) {
    try {
        return { value: text.trim() ? JSON.parse(text) : {}, error: null };
    }
    catch (error) {
        return { value: null, error: error instanceof Error ? error.message : String(error) };
    }
}
export function readRawConfig() {
    const configPath = getConfigPath();
    if (!fs.existsSync(configPath)) {
        return { exists: false, path: configPath, jsonText: '', parseError: null, rawObject: {} };
    }
    const jsonText = fs.readFileSync(configPath, 'utf8');
    const parsed = parseJsonText(jsonText);
    return {
        exists: true,
        path: configPath,
        jsonText,
        parseError: parsed.error,
        rawObject: parsed.error || !isJsonObject(parsed.value) ? null : parsed.value,
    };
}
export function getEffectiveConfig(raw = readRawConfig().rawObject ?? {}) {
    const diagnostics = { errors: [], warnings: [] };
    if (!isJsonObject(raw)) {
        diagnostics.errors.push('配置必须是 JSON object。');
        return { config: mergeConfig({}), diagnostics };
    }
    const effective = mergeConfig(raw);
    return { config: effective, diagnostics };
}
export function validateConfigDraft(draft) {
    return getEffectiveConfig(draft);
}
function normalizeComparable(value) {
    return formatJson(value).trimEnd().split('\n');
}
function collectSemanticDiff(before, after, prefix = '') {
    const changes = [];
    if (!isJsonObject(before) || !isJsonObject(after)) {
        if (JSON.stringify(before) !== JSON.stringify(after)) {
            changes.push(`${prefix || 'root'} 已修改`);
        }
        return changes;
    }
    const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)])).sort();
    for (const key of keys) {
        const path = prefix ? `${prefix}.${key}` : key;
        const left = before[key];
        const right = after[key];
        if (!(key in before)) {
            changes.push(`新增 ${path}`);
        }
        else if (!(key in after)) {
            changes.push(`删除 ${path}`);
        }
        else if (isJsonObject(left) && isJsonObject(right)) {
            changes.push(...collectSemanticDiff(left, right, path));
        }
        else if (JSON.stringify(left) !== JSON.stringify(right)) {
            changes.push(`修改 ${path}: ${JSON.stringify(left)} → ${JSON.stringify(right)}`);
        }
    }
    return changes;
}
export function createConfigDiff(before, after) {
    const beforeLines = normalizeComparable(before);
    const afterLines = normalizeComparable(after);
    const beforeSet = new Set(beforeLines);
    const afterSet = new Set(afterLines);
    const diff = [];
    for (const line of beforeLines) {
        if (!afterSet.has(line)) {
            diff.push(`- ${line}`);
        }
    }
    for (const line of afterLines) {
        if (!beforeSet.has(line)) {
            diff.push(`+ ${line}`);
        }
    }
    const beforeText = `${beforeLines.join('\n')}\n`;
    const afterText = `${afterLines.join('\n')}\n`;
    const hash = crypto.createHash('sha256').update(`${beforeText}\n---\n${afterText}`).digest('hex');
    return {
        hash,
        changed: beforeText !== afterText,
        diff,
        semantic: collectSemanticDiff(before, after),
        beforeText,
        afterText,
    };
}
export function saveConfigDraft(input) {
    const raw = readRawConfig();
    if (raw.parseError) {
        throw new Error(`当前 config.json 不是合法 JSON：${raw.parseError}`);
    }
    if (!isJsonObject(input.draft)) {
        throw new Error('保存内容必须是 JSON object。');
    }
    const before = raw.rawObject ?? {};
    const validation = validateConfigDraft(input.draft);
    if (validation.diagnostics.errors.length > 0) {
        throw new Error(validation.diagnostics.errors.join('\n'));
    }
    const diff = createConfigDiff(before, input.draft);
    if (!input.confirm) {
        throw new Error('保存配置需要 confirm=true。');
    }
    if (input.expectedDiffHash && input.expectedDiffHash !== diff.hash) {
        throw new Error('配置 diff 已变化，请重新确认后保存。');
    }
    const backup = createBackup('config', raw.path);
    atomicWriteFile(raw.path, formatJson(input.draft));
    return { effective: validation.config, diff, backup };
}
export function resetConfig(confirm) {
    if (!confirm) {
        throw new Error('重置配置需要 confirm=true。');
    }
    return saveConfigDraft({ draft: DEFAULT_CONFIG, confirm: true });
}
export const configBackups = {
    create: () => createBackup('config', getConfigPath()),
    list: () => listBackups('config'),
    restore: (backupPath) => restoreBackup(backupPath, getConfigPath()),
};
//# sourceMappingURL=config-service.js.map