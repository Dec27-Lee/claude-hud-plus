import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configBackups, createConfigDiff, getEffectiveConfig, readRawConfig, resetConfig, saveConfigDraft, validateConfigDraft } from '../services/config-service.js';
import { renderPreview } from '../services/preview-service.js';
import { getStatusLineState, planStatusLineCommand, saveStatusLineCommand } from '../services/statusline-service.js';
import { diagnoseCcr, getCcrStatus } from '../services/ccr-service.js';
import { commandDiff, listCommands, readCommand, restoreDefaultCommand, saveCommand } from '../services/command-service.js';
import { runMaintenanceChecks } from '../services/maintenance-service.js';
import { getDiagnosticsReport } from '../services/diagnostic-service.js';
import { ACTIVITY_FIELD_REGISTRY, COLOR_FIELD_REGISTRY, COMMAND_REGISTRY, CONFIG_FIELD_REGISTRY, DISPLAY_FIELD_REGISTRY, GIT_FIELD_REGISTRY, ROW_ITEM_REGISTRY } from '../schema/index.js';
import { isAuthorized } from '../security/local-auth.js';
function sendJson(res, status, body) {
    res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
    });
    res.end(JSON.stringify(body, null, 2));
}
async function readBody(req) {
    const chunks = [];
    for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString('utf8');
    if (!text.trim()) {
        return {};
    }
    return JSON.parse(text);
}
function requireAuth(req, res, url, token) {
    if (isAuthorized(req, url, token)) {
        return true;
    }
    sendJson(res, 401, { error: 'Unauthorized' });
    return false;
}
function isCommandName(value) {
    return value in COMMAND_REGISTRY;
}
function readProjectDocument(fileName) {
    const candidates = [
        path.resolve(process.cwd(), fileName),
        path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..', fileName),
        path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', fileName),
    ];
    const filePath = candidates.find(candidate => fs.existsSync(candidate));
    if (!filePath)
        throw new Error(`找不到 ${fileName}。`);
    return { fileName, content: fs.readFileSync(filePath, 'utf8') };
}
export async function handleApi(req, res, url, options) {
    if (!url.pathname.startsWith('/api/')) {
        return false;
    }
    try {
        if (url.pathname === '/api/health') {
            sendJson(res, 200, { ok: true, pid: process.pid });
            return true;
        }
        if (!requireAuth(req, res, url, options.token)) {
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/overview') {
            sendJson(res, 200, {
                config: readRawConfig(),
                statusLine: getStatusLineState(),
                ccr: getCcrStatus(),
                maintenance: runMaintenanceChecks(),
            });
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/diagnostics') {
            sendJson(res, 200, getDiagnosticsReport());
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/config/raw') {
            sendJson(res, 200, readRawConfig());
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/config/effective') {
            const raw = readRawConfig();
            sendJson(res, 200, raw.parseError ? { config: null, diagnostics: { errors: [raw.parseError], warnings: [] } } : getEffectiveConfig(raw.rawObject ?? {}));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/config/validate') {
            const body = await readBody(req);
            sendJson(res, 200, validateConfigDraft(body.draft ?? body));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/config/preview') {
            const body = await readBody(req);
            sendJson(res, 200, renderPreview(body));
            return true;
        }
        if ((req.method === 'GET' || req.method === 'POST') && url.pathname === '/api/config/diff') {
            const raw = readRawConfig();
            const body = req.method === 'POST' ? await readBody(req) : {};
            sendJson(res, 200, createConfigDiff(raw.rawObject ?? {}, body.draft ?? raw.rawObject ?? {}));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/config/save') {
            const body = await readBody(req);
            sendJson(res, 200, saveConfigDraft({ draft: body.draft, confirm: body.confirm, expectedDiffHash: body.expectedDiffHash }));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/config/reset') {
            const body = await readBody(req);
            sendJson(res, 200, resetConfig(Boolean(body.confirm)));
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/backups') {
            sendJson(res, 200, configBackups.list());
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/backups/create') {
            sendJson(res, 200, configBackups.create());
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/backups/restore') {
            const body = await readBody(req);
            if (!body.path)
                throw new Error('缺少 backup path。');
            sendJson(res, 200, configBackups.restore(body.path));
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/statusline') {
            sendJson(res, 200, getStatusLineState());
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/statusline/plan') {
            const body = await readBody(req);
            if (!body.command)
                throw new Error('缺少 statusLine command。');
            sendJson(res, 200, planStatusLineCommand(body.command));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/statusline/save') {
            const body = await readBody(req);
            if (!body.command)
                throw new Error('缺少 statusLine command。');
            sendJson(res, 200, saveStatusLineCommand(body.command, Boolean(body.confirm)));
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/statusline/test') {
            sendJson(res, 200, { ok: true, message: 'statusLine 冒烟测试需要由 /setup 或终端命令执行；UI 当前只返回计划。' });
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/ccr/status') {
            sendJson(res, 200, getCcrStatus());
            return true;
        }
        if (req.method === 'POST' && url.pathname === '/api/ccr/diagnose') {
            sendJson(res, 200, diagnoseCcr());
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/docs/readme') {
            sendJson(res, 200, readProjectDocument('README.md'));
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/docs/changelog') {
            sendJson(res, 200, readProjectDocument('CHANGELOG.md'));
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/commands') {
            sendJson(res, 200, listCommands());
            return true;
        }
        const commandMatch = /^\/api\/commands\/([^/]+)(?:\/(diff|save|restore-default))?$/.exec(url.pathname);
        if (commandMatch) {
            const [, rawName, action] = commandMatch;
            if (!isCommandName(rawName))
                throw new Error(`未知 command: ${rawName}`);
            if (req.method === 'GET' && !action) {
                sendJson(res, 200, readCommand(rawName));
                return true;
            }
            const body = await readBody(req);
            if (req.method === 'GET' && action === 'diff') {
                sendJson(res, 200, commandDiff(rawName, typeof body.draft === 'string' ? body.draft : ''));
                return true;
            }
            if (req.method === 'POST' && action === 'save') {
                sendJson(res, 200, saveCommand(rawName, String(body.content ?? body.draft ?? ''), Boolean(body.confirm)));
                return true;
            }
            if (req.method === 'POST' && action === 'restore-default') {
                sendJson(res, 200, restoreDefaultCommand(rawName, Boolean(body.confirm)));
                return true;
            }
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/row-items') {
            sendJson(res, 200, ROW_ITEM_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/display-items') {
            sendJson(res, 200, DISPLAY_FIELD_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/activity-items') {
            sendJson(res, 200, ACTIVITY_FIELD_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/git-items') {
            sendJson(res, 200, GIT_FIELD_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/color-items') {
            sendJson(res, 200, COLOR_FIELD_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/commands') {
            sendJson(res, 200, COMMAND_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/registry/fields') {
            sendJson(res, 200, CONFIG_FIELD_REGISTRY);
            return true;
        }
        if (req.method === 'GET' && url.pathname === '/api/maintenance/checks') {
            sendJson(res, 200, runMaintenanceChecks());
            return true;
        }
        sendJson(res, 404, { error: 'Not found' });
        return true;
    }
    catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : String(error) });
        return true;
    }
}
//# sourceMappingURL=router.js.map