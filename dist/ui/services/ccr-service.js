import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { redactObject } from '../security/redact.js';
function readJson(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            return null;
        }
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    }
    catch {
        return null;
    }
}
export function getCcrStatus() {
    const configPath = path.join(os.homedir(), '.claude-code-router', 'config.json');
    const config = readJson(configPath);
    const baseUrl = process.env.ANTHROPIC_BASE_URL || process.env.ANTHROPIC_API_BASE_URL || '';
    const host = typeof config?.HOST === 'string' ? config.HOST : '127.0.0.1';
    const port = typeof config?.PORT === 'number' || typeof config?.PORT === 'string' ? String(config.PORT) : '';
    const expected = port ? `${host}:${port}` : '';
    return {
        configPath,
        configExists: Boolean(config),
        baseUrl: baseUrl ? '[set]' : '',
        matchesCurrentBaseUrl: expected ? baseUrl.includes(expected) : false,
        ccr: config ? redactObject(config) : null,
        diagnostics: config ? [] : ['未找到 Claude Code Router config.json。'],
    };
}
export function diagnoseCcr() {
    return {
        ...getCcrStatus(),
        actions: [
            '本页面只做诊断，不会切换直连/CCR。',
            '如果缺少会话级 ccr-model.json，请在 Claude Code 中运行 /claude-hud-plus:setup 并按提示确认 CCR hook。',
        ],
    };
}
//# sourceMappingURL=ccr-service.js.map