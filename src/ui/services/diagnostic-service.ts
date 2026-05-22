import * as fs from 'node:fs';
import * as path from 'node:path';
import { getEffectiveConfig, readRawConfig } from './config-service.js';
import { getCcrStatus } from './ccr-service.js';
import { getStatusLineState } from './statusline-service.js';
import { renderPreview } from './preview-service.js';
import { ROW_ITEM_REGISTRY } from '../schema/index.js';
import type { JsonObject } from '../shared/api-types.js';

type DiagnosticStatus = 'ok' | 'warning' | 'error' | 'info';
type DiagnosticCategory = 'statusline' | 'config' | 'render' | 'terminal' | 'ccr';
type DiagnosticScenario = 'not-visible' | 'not-updated' | 'preview-differs' | 'model-name' | 'width' | 'ccr';

export interface DiagnosticCheck {
  id: string;
  category: DiagnosticCategory;
  scenarios: DiagnosticScenario[];
  status: DiagnosticStatus;
  title: string;
  summary: string;
  details: string[];
  suggestion?: string;
  action?: {
    label: string;
    type: 'open-json' | 'copy' | 'repair-statusline' | 'run-setup';
    confirmRequired?: boolean;
  };
}

export interface DiagnosticScenarioDefinition {
  id: DiagnosticScenario;
  title: string;
  description: string;
}

export interface DiagnosticsReport {
  overall: {
    status: DiagnosticStatus;
    summary: string;
    counts: Record<DiagnosticStatus, number>;
  };
  scenarios: DiagnosticScenarioDefinition[];
  checks: DiagnosticCheck[];
  raw: Record<string, unknown>;
}

const scenarios: DiagnosticScenarioDefinition[] = [
  { id: 'not-visible', title: '状态栏完全不显示', description: '检查 Claude Code 是否正确调用 claude-hud-plus。' },
  { id: 'not-updated', title: '保存配置后没变化', description: '检查配置文件、statusLine 指向和渲染链路。' },
  { id: 'preview-differs', title: '预览正常但 Claude Code 不正常', description: '对比 UI 预览与真实 statusLine 运行环境。' },
  { id: 'model-name', title: '模型名不对', description: '检查 modelFormat、modelOverride 和 CCR 路由影响。' },
  { id: 'width', title: '宽度 / 换行异常', description: '检查 maxWidth、rowOverflow 和终端宽度探测。' },
  { id: 'ccr', title: 'CCR 路由异常', description: '检查 CCR 配置和当前 ANTHROPIC_BASE_URL 状态。' },
];

function check(status: DiagnosticStatus, input: Omit<DiagnosticCheck, 'status'>): DiagnosticCheck {
  return { status, ...input };
}

function pathExists(filePath: string | null | undefined): boolean {
  return Boolean(filePath) && fs.existsSync(filePath as string);
}

function extractPowerShellFile(command: string | null): string | null {
  if (!command) return null;
  const match = /-File\s+"([^"]+)"|-File\s+([^\s]+)/i.exec(command);
  return match?.[1] ?? match?.[2] ?? null;
}

function hasModernWidthProbe(filePath: string | null): boolean {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, 'utf8');
  return content.includes('RawUI.WindowSize.Width') && content.includes('CLAUDE_HUD_TERMINAL_WIDTH');
}

function collectUnknownTopLevelFields(raw: JsonObject | null): string[] {
  if (!raw) return [];
  const known = new Set(['language', 'rows', 'rowOverflow', 'activityLine', 'showSeparators', 'pathLevels', 'maxWidth', 'elementOrder', 'gitStatus', 'display', 'colors']);
  return Object.keys(raw).filter(key => !known.has(key));
}

function collectInvalidRowItems(raw: JsonObject | null): string[] {
  const rows = raw?.rows;
  if (!Array.isArray(rows)) return [];
  const known = new Set(Object.keys(ROW_ITEM_REGISTRY));
  return rows.flatMap(row => Array.isArray(row) ? row : []).filter((item): item is string => typeof item === 'string' && !known.has(item));
}

function statusRank(status: DiagnosticStatus): number {
  return { error: 3, warning: 2, info: 1, ok: 0 }[status];
}

export function getDiagnosticsReport(): DiagnosticsReport {
  const statusLine = getStatusLineState();
  const rawConfig = readRawConfig();
  const effective = rawConfig.parseError ? null : getEffectiveConfig(rawConfig.rawObject ?? {});
  const ccr = getCcrStatus();
  const checks: DiagnosticCheck[] = [];
  const wrapperPath = extractPowerShellFile(statusLine.command);
  const wrapperExists = pathExists(wrapperPath);
  const modernWidthProbe = hasModernWidthProbe(wrapperPath);

  checks.push(statusLine.configured
    ? check('ok', {
      id: 'statusline-configured', category: 'statusline', scenarios: ['not-visible', 'not-updated', 'preview-differs'],
      title: 'statusLine 已配置', summary: 'settings.json 中存在 claude-hud-plus statusLine command。',
      details: [`settings.json: ${statusLine.path}`, `command: ${statusLine.command ?? ''}`],
    })
    : check('error', {
      id: 'statusline-missing', category: 'statusline', scenarios: ['not-visible', 'not-updated'],
      title: 'statusLine 未正确配置', summary: 'Claude Code 可能没有调用 claude-hud-plus。',
      details: statusLine.diagnostics,
      suggestion: '重新执行 /claude-hud-plus:setup，或在 UI 中使用 statusLine 修复方案。',
      action: { label: '重新执行 setup', type: 'run-setup', confirmRequired: true },
    }));

  if (wrapperPath) {
    checks.push(wrapperExists
      ? check('ok', {
        id: 'wrapper-exists', category: 'statusline', scenarios: ['not-visible', 'preview-differs', 'width'],
        title: 'statusLine wrapper 存在', summary: 'settings.json 指向的包装脚本存在。',
        details: [wrapperPath],
      })
      : check('error', {
        id: 'wrapper-missing', category: 'statusline', scenarios: ['not-visible', 'not-updated'],
        title: 'statusLine wrapper 缺失', summary: 'settings.json 指向的包装脚本不存在。',
        details: [wrapperPath],
        suggestion: '重新执行 /claude-hud-plus:setup 生成 wrapper。',
        action: { label: '重新执行 setup', type: 'run-setup', confirmRequired: true },
      }));
    checks.push(modernWidthProbe
      ? check('ok', {
        id: 'wrapper-width-modern', category: 'terminal', scenarios: ['width', 'preview-differs'],
        title: '终端宽度探测逻辑已更新', summary: 'wrapper 会优先从 RawUI 和 Console 探测实时窗口宽度，再回退到 COLUMNS。',
        details: [wrapperPath],
      })
      : check('warning', {
        id: 'wrapper-width-old', category: 'terminal', scenarios: ['width', 'preview-differs'],
        title: 'wrapper 宽度探测可能偏旧', summary: '旧版 wrapper 在 VS Code / PowerShell 管道场景可能拿不到当前终端宽度。',
        details: wrapperExists ? ['未检测到 RawUI.WindowSize.Width 多来源探测逻辑。'] : ['wrapper 不存在，无法检查宽度逻辑。'],
        suggestion: '重新执行 /claude-hud-plus:setup，或更新 statusline.ps1。',
      }));
  }

  checks.push(rawConfig.exists
    ? check(rawConfig.parseError ? 'error' : 'ok', {
      id: 'config-readable', category: 'config', scenarios: ['not-updated', 'preview-differs'],
      title: rawConfig.parseError ? 'config.json 解析失败' : 'config.json 可读取',
      summary: rawConfig.parseError ? '当前配置不是合法 JSON，HUD 会回退或无法按预期渲染。' : '当前配置文件存在且可以解析。',
      details: [rawConfig.path, ...(rawConfig.parseError ? [rawConfig.parseError] : [])],
      suggestion: rawConfig.parseError ? '打开 JSON 弹窗或配置文件修正语法错误。' : undefined,
      action: rawConfig.parseError ? { label: '查看 JSON', type: 'open-json' } : undefined,
    })
    : check('info', {
      id: 'config-missing', category: 'config', scenarios: ['not-updated'],
      title: 'config.json 尚未创建', summary: 'HUD 会使用默认配置运行。',
      details: [rawConfig.path],
      suggestion: '在布局编辑器保存一次配置后会生成 config.json。',
    }));

  const unknownFields = collectUnknownTopLevelFields(rawConfig.rawObject);
  if (unknownFields.length > 0) {
    checks.push(check('info', {
      id: 'config-unknown-fields', category: 'config', scenarios: ['not-updated'],
      title: '配置包含未知顶层字段', summary: 'UI 保存会保留未知字段，但它们不一定影响 HUD 渲染。',
      details: unknownFields,
      suggestion: '如果这些字段来自旧版本配置，可确认是否仍需要保留。',
    }));
  }

  const invalidRows = collectInvalidRowItems(rawConfig.rawObject);
  checks.push(invalidRows.length === 0
    ? check('ok', {
      id: 'rows-valid', category: 'config', scenarios: ['not-updated', 'preview-differs'],
      title: 'rows 布局组件有效', summary: '当前 rows 中的组件都能被 UI registry 和渲染器识别。',
      details: [],
    })
    : check('error', {
      id: 'rows-invalid', category: 'config', scenarios: ['not-updated', 'preview-differs'],
      title: 'rows 包含未知组件', summary: '未知 row item 不会按预期渲染。',
      details: invalidRows,
      suggestion: '在布局编辑器移除未知组件，或修正 config.json。',
    }));

  if (effective?.config) {
    const render = renderPreview({ config: effective.config, terminalWidth: effective.config.maxWidth ?? 120 });
    checks.push(render.plainText.trim().length > 0
      ? check('ok', {
        id: 'render-ok', category: 'render', scenarios: ['not-updated', 'preview-differs'],
        title: '当前配置可以渲染', summary: '用当前 effective config 运行预览渲染成功。',
        details: [`输出行数：${render.plainText.split('\n').length}`, `预览宽度：${render.width ?? 'auto'}`],
      })
      : check('error', {
        id: 'render-empty', category: 'render', scenarios: ['not-updated', 'preview-differs'],
        title: '当前配置渲染为空', summary: '配置可能关闭了所有可见组件。',
        details: [],
        suggestion: '在布局编辑器检查 rows 是否为空，或恢复默认布局。',
      }));
    checks.push(effective.config.maxWidth && effective.config.maxWidth > 0
      ? check('info', {
        id: 'width-fixed', category: 'terminal', scenarios: ['width'],
        title: '当前使用固定宽度', summary: `maxWidth=${effective.config.maxWidth}，HUD 不会跟随终端宽度自动变化。`,
        details: ['如果希望自适应终端宽度，请清空 maxWidth 或设为 0。'],
      })
      : check('info', {
        id: 'width-auto', category: 'terminal', scenarios: ['width'],
        title: '当前使用动态终端宽度', summary: 'maxWidth 未固定，真实状态栏宽度取决于 wrapper 注入的终端列数。',
        details: ['Windows / VS Code 终端依赖 statusline.ps1 的多来源宽度探测。'],
      }));
  }

  const baseUrlSet = Boolean(ccr.baseUrl);
  const ccrConfigExists = Boolean(ccr.configExists);
  checks.push(baseUrlSet || ccrConfigExists
    ? check(ccr.matchesCurrentBaseUrl ? 'info' : 'warning', {
      id: 'ccr-detected', category: 'ccr', scenarios: ['ccr', 'model-name', 'preview-differs'],
      title: '检测到 CCR / 路由相关环境', summary: ccr.matchesCurrentBaseUrl ? '当前 ANTHROPIC_BASE_URL 看起来匹配 CCR 配置。' : '检测到 CCR 配置或 base URL，但当前地址不一定匹配。',
      details: [`CCR config: ${ccr.configPath}`, `baseUrl: ${ccr.baseUrl || '[not set]'}`, `matches: ${String(ccr.matchesCurrentBaseUrl)}`],
      suggestion: 'CCR 自定义 route 名可能绕过 modelFormat；需要稳定显示时优先使用 display.modelOverride。',
    })
    : check('ok', {
      id: 'ccr-not-detected', category: 'ccr', scenarios: ['ccr', 'model-name'],
      title: '未检测到 CCR 中转', summary: '当前环境未发现 CCR base URL 或配置。',
      details: [],
    }));

  const counts: Record<DiagnosticStatus, number> = { ok: 0, warning: 0, error: 0, info: 0 };
  for (const item of checks) counts[item.status] += 1;
  const worst = checks.reduce<DiagnosticStatus>((current, item) => statusRank(item.status) > statusRank(current) ? item.status : current, 'ok');
  const summary = worst === 'error'
    ? '发现需要处理的问题。'
    : worst === 'warning'
      ? '整体可用，但有建议修复项。'
      : '诊断未发现阻塞问题。';

  return {
    overall: { status: worst, summary, counts },
    scenarios,
    checks,
    raw: { config: rawConfig, effective: effective?.config ?? null, statusLine, ccr },
  };
}
