import * as process from 'node:process';
import { mergeConfig } from '../../config.js';
import { setLanguage } from '../../i18n/index.js';
import { applyContextWindowSizeOverride } from '../../plus/context-window-override.js';
import { renderToLines } from '../../render/index.js';
const ANSI_ESCAPE_GLOBAL = /(?:\x1b\[[0-9;]*m|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\))/g;
function stripAnsi(value) {
    return value.replace(ANSI_ESCAPE_GLOBAL, '');
}
function escapeHtml(value) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}
function xterm256ToHex(code) {
    const basic = [
        '#000000', '#800000', '#008000', '#808000', '#000080', '#800080', '#008080', '#c0c0c0',
        '#808080', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff',
    ];
    if (code < basic.length)
        return basic[code];
    if (code >= 16 && code <= 231) {
        const index = code - 16;
        const r = Math.floor(index / 36);
        const g = Math.floor((index % 36) / 6);
        const b = index % 6;
        const channel = (value) => value === 0 ? 0 : 55 + value * 40;
        return `#${[channel(r), channel(g), channel(b)].map(value => value.toString(16).padStart(2, '0')).join('')}`;
    }
    if (code >= 232 && code <= 255) {
        const level = 8 + (code - 232) * 10;
        return `#${[level, level, level].map(value => value.toString(16).padStart(2, '0')).join('')}`;
    }
    return '#e5e7eb';
}
const ANSI_PALETTES = {
    dark: {
        normal: ['#111827', '#ef4444', '#22c55e', '#eab308', '#3b82f6', '#d946ef', '#06b6d4', '#e5e7eb'],
        bright: ['#64748b', '#f87171', '#4ade80', '#facc15', '#60a5fa', '#e879f9', '#22d3ee', '#f8fafc'],
    },
    light: {
        normal: ['#111827', '#dc2626', '#15803d', '#a16207', '#2563eb', '#9333ea', '#0891b2', '#374151'],
        bright: ['#6b7280', '#b91c1c', '#166534', '#854d0e', '#1d4ed8', '#7e22ce', '#0e7490', '#111827'],
    },
};
function normalizePreviewTheme(value) {
    return value === 'light' ? 'light' : 'dark';
}
function ansiCodesToStyle(codes, theme) {
    let color = null;
    let opacity = null;
    const palette = ANSI_PALETTES[theme];
    for (let index = 0; index < codes.length; index += 1) {
        const code = codes[index];
        if (code === 2)
            opacity = '0.62';
        if (code >= 30 && code <= 37) {
            color = palette.normal[code - 30];
        }
        if (code >= 90 && code <= 97) {
            color = palette.bright[code - 90];
        }
        if (code === 38 && codes[index + 1] === 5 && typeof codes[index + 2] === 'number') {
            color = xterm256ToHex(codes[index + 2]);
            index += 2;
        }
        if (code === 38 && codes[index + 1] === 2 && codes.length >= index + 4) {
            color = `rgb(${codes[index + 2]}, ${codes[index + 3]}, ${codes[index + 4]})`;
            index += 4;
        }
    }
    const styles = [color ? `color:${color}` : null, opacity ? `opacity:${opacity}` : null].filter(Boolean);
    return styles.length > 0 ? styles.join(';') : null;
}
function ansiToHtml(value, theme) {
    let html = '';
    let cursor = 0;
    let spanOpen = false;
    const pattern = /\x1b\[([0-9;]*)m|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
    for (const match of value.matchAll(pattern)) {
        html += escapeHtml(value.slice(cursor, match.index));
        cursor = (match.index ?? 0) + match[0].length;
        if (match[0].startsWith('\x1b]')) {
            continue;
        }
        const codes = (match[1] || '0').split(';').filter(Boolean).map(Number);
        if (codes.length === 0 || codes.includes(0)) {
            if (spanOpen) {
                html += '</span>';
                spanOpen = false;
            }
            continue;
        }
        const style = ansiCodesToStyle(codes, theme);
        if (style) {
            if (spanOpen)
                html += '</span>';
            html += `<span style="${style}">`;
            spanOpen = true;
        }
    }
    html += escapeHtml(value.slice(cursor));
    if (spanOpen)
        html += '</span>';
    return html;
}
export function createPreviewContext(config, overrides) {
    const cwd = process.cwd();
    const stdin = {
        cwd,
        transcript_path: `${cwd}/preview.jsonl`,
        workspace: {
            current_dir: cwd,
            project_dir: cwd,
            added_dirs: [`${cwd}/research`],
        },
        model: {
            id: 'claude-opus-4-7',
            display_name: 'Claude Opus 4.7 (1M context)',
        },
        context_window: {
            context_window_size: 270000,
            current_usage: {
                input_tokens: 222000,
                output_tokens: 12000,
                cache_creation_input_tokens: 24000,
                cache_read_input_tokens: 98000,
            },
            used_percentage: 82,
            remaining_percentage: 18,
        },
        cost: {
            total_cost_usd: 12.34,
            total_duration_ms: 580000,
            total_api_duration_ms: 410000,
            total_lines_added: 120,
            total_lines_removed: 18,
        },
        rate_limits: {
            five_hour: { used_percentage: 42, resets_at: Date.now() + 90 * 60 * 1000 },
            seven_day: { used_percentage: 82, resets_at: Date.now() + 2 * 24 * 60 * 60 * 1000 },
        },
        ...overrides?.stdin,
    };
    applyContextWindowSizeOverride(stdin, config);
    const transcript = {
        tools: [
            { id: 'tool-1', name: 'Read', target: 'src/config.ts', status: 'completed', startTime: new Date(Date.now() - 8000), endTime: new Date(Date.now() - 5000) },
            { id: 'tool-2', name: 'mcp__chrome-devtools__take_snapshot', target: 'http://127.0.0.1:17321', status: 'running', startTime: new Date(Date.now() - 3000) },
            { id: 'tool-3', name: 'mcp__plugin_figma_figma__get_design_context', target: 'HUD preview frame', status: 'completed', startTime: new Date(Date.now() - 18000), endTime: new Date(Date.now() - 12000) },
        ],
        agents: [
            { id: 'agent-1', type: 'Explore', model: 'sonnet', description: '检查配置项', status: 'completed', startTime: new Date(Date.now() - 60000), endTime: new Date(Date.now() - 40000) },
            { id: 'agent-2', type: 'Plan', model: 'opus', description: '整理 UI 交互', status: 'running', startTime: new Date(Date.now() - 25000) },
        ],
        todos: [
            { content: '实现本地配置控制台', status: 'in_progress' },
            { content: '补齐 UI 测试', status: 'pending' },
        ],
        sessionStart: new Date(Date.now() - 36 * 60 * 1000),
        sessionName: 'Claude HUD Plus UI',
        lastAssistantResponseAt: new Date(Date.now() - 45 * 1000),
        compactionCount: 2,
        sessionTokens: {
            inputTokens: 11400000,
            outputTokens: 378000,
            cacheCreationTokens: 2400000,
            cacheReadTokens: 131000000,
        },
        ...overrides?.transcript,
    };
    return {
        stdin,
        transcript,
        claudeMdCount: 2,
        rulesCount: 1,
        mcpCount: 3,
        hooksCount: 0,
        sessionDuration: '36m',
        gitStatus: {
            branch: 'main',
            isDirty: true,
            ahead: 7,
            behind: 2,
            lineDiff: { added: 128, deleted: 24 },
            fileStats: {
                modified: 3,
                added: 1,
                deleted: 0,
                untracked: 2,
                trackedFiles: [
                    { basename: 'app.tsx', fullPath: `${cwd}/src/ui/web/app.tsx`, type: 'modified', lineDiff: { added: 84, deleted: 12 } },
                    { basename: 'preview-service.ts', fullPath: `${cwd}/src/ui/services/preview-service.ts`, type: 'modified', lineDiff: { added: 44, deleted: 12 } },
                ],
            },
        },
        usageData: { fiveHour: 42, sevenDay: 82, fiveHourResetAt: new Date(Date.now() + 90 * 60 * 1000), sevenDayResetAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) },
        memoryUsage: { totalBytes: 32 * 1024 * 1024 * 1024, usedBytes: 30 * 1024 * 1024 * 1024, freeBytes: 2 * 1024 * 1024 * 1024, usedPercent: 92 },
        config,
        extraLabel: null,
        outputStyle: 'default',
        claudeCodeVersion: '2.x',
        effortLevel: 'max',
        effortSymbol: '✶',
    };
}
export function renderPreview(input) {
    const previewTheme = normalizePreviewTheme(input.previewTheme);
    const config = mergeConfig((input.config ?? {}));
    setLanguage(config.language);
    const width = typeof input.terminalWidth === 'number' && Number.isFinite(input.terminalWidth)
        ? Math.max(1, Math.floor(input.terminalWidth))
        : null;
    const ctx = createPreviewContext(config, { stdin: input.stdin, transcript: input.transcript });
    const previousBaseUrl = process.env.ANTHROPIC_BASE_URL;
    const previousApiBaseUrl = process.env.ANTHROPIC_API_BASE_URL;
    delete process.env.ANTHROPIC_BASE_URL;
    delete process.env.ANTHROPIC_API_BASE_URL;
    let lines;
    try {
        lines = renderToLines(ctx, { width });
    }
    finally {
        if (previousBaseUrl === undefined)
            delete process.env.ANTHROPIC_BASE_URL;
        else
            process.env.ANTHROPIC_BASE_URL = previousBaseUrl;
        if (previousApiBaseUrl === undefined)
            delete process.env.ANTHROPIC_API_BASE_URL;
        else
            process.env.ANTHROPIC_API_BASE_URL = previousApiBaseUrl;
    }
    const plainLines = lines.map(stripAnsi);
    return {
        lines,
        text: lines.join('\n'),
        plainText: plainLines.join('\n'),
        html: `<pre class="ansi-preview ansi-preview-${previewTheme}">${lines.map(line => ansiToHtml(line, previewTheme)).join('\n')}</pre>`,
        width,
        warnings: [],
    };
}
//# sourceMappingURL=preview-service.js.map