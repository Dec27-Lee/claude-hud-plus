import type { ActivityItem, ActivityWarningItem } from '../config.js';
import type { AgentEntry, RenderContext, TodoItem, ToolEntry } from '../types.js';
import { green, labelTitle, labelValue, yellow } from './colors.js';
import { renderAgentsPart } from './agents-line.js';
import { renderTodosLine } from './todos-line.js';
import { renderToolsLine } from './tools-line.js';
import { renderEnvironmentLine, renderMemoryLine, renderPromptCacheLine, renderSessionTimeLine, renderUsageLine } from './lines/index.js';

const ANSI_ESCAPE_GLOBAL = /(?:\x1b\[[0-9;]*m|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\))/g;
const ACTIVITY_ITEM_ORDER: ActivityItem[] = ['todos', 'agents', 'tools', 'sessionTime'];
const ACTIVITY_WARNING_ORDER: ActivityWarningItem[] = ['usage', 'memory', 'environment', 'promptCache'];

export function renderActivityLine(ctx: RenderContext, maxWidth?: number | null): string | null {
  const mode = ctx.config.activityLine.mode;
  if (mode === 'summary') {
    return renderSummary(ctx);
  }

  const details = renderDetails(ctx);
  if (!details || mode === 'details') {
    return details;
  }

  const ratio = ctx.config.activityLine.maxWidthRatio;
  const widthLimit = maxWidth && maxWidth > 0 ? Math.floor(maxWidth * ratio) : null;
  if (!widthLimit || visibleLength(details) <= widthLimit) {
    return details;
  }

  return renderSummary(ctx) ?? details;
}

function renderDetails(ctx: RenderContext): string | null {
  const parts = [
    ...enabledWarnings(ctx).map(item => renderWarningDetail(ctx, item)),
    ...enabledItems(ctx).map(item => renderActivityDetail(ctx, item)),
  ].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(' ') : null;
}

function enabledItems(ctx: RenderContext): ActivityItem[] {
  return ACTIVITY_ITEM_ORDER.filter(item => ctx.config.activityLine.items[item]);
}

function enabledWarnings(ctx: RenderContext): ActivityWarningItem[] {
  return ACTIVITY_WARNING_ORDER.filter(item => ctx.config.activityLine.warnings[item]);
}

function renderActivityDetail(ctx: RenderContext, item: ActivityItem): string | null {
  switch (item) {
    case 'tools':
      return renderToolsDetail(ctx);
    case 'agents':
      return renderAgentsPart(ctx);
    case 'todos':
      return renderTodosLine(ctx);
    case 'sessionTime':
      return renderSessionTimeLine(withDisplay(ctx, { showSessionStartDate: true, showLastResponseAt: true }));
  }
}

function renderWarningDetail(ctx: RenderContext, item: ActivityWarningItem): string | null {
  switch (item) {
    case 'usage':
      return renderUsageLine(withDisplay(ctx, { showUsage: true }));
    case 'memory':
      return renderMemoryLine(withDisplay(ctx, { showMemoryUsage: true }));
    case 'environment':
      return renderEnvironmentLine(ctx);
    case 'promptCache':
      return renderPromptCacheLine(withDisplay(ctx, { showPromptCache: true }));
  }
}

function renderToolsDetail(ctx: RenderContext): string | null {
  if (ctx.config.activityLine.toolNameFormat === 'full') {
    return renderToolsLine(ctx);
  }

  return renderToolsLine({
    ...ctx,
    transcript: {
      ...ctx.transcript,
      tools: ctx.transcript.tools.map(tool => ({
        ...tool,
        name: shortToolName(tool.name),
      })),
    },
  });
}

function renderSummary(ctx: RenderContext): string | null {
  const parts = [
    ...enabledWarnings(ctx).map(item => renderWarningSummary(ctx, item)),
    ...enabledItems(ctx).map(item => renderActivitySummary(ctx, item)),
  ].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(' | ') : null;
}

function renderActivitySummary(ctx: RenderContext, item: ActivityItem): string | null {
  switch (item) {
    case 'tools':
      return renderToolSummary(ctx.transcript.tools, ctx);
    case 'agents':
      return renderAgentSummary(ctx.transcript.agents, ctx);
    case 'todos':
      return renderTodoSummary(ctx.transcript.todos, ctx);
    case 'sessionTime':
      return renderSessionTimeLine(withDisplay(ctx, { showSessionStartDate: true, showLastResponseAt: true }));
  }
}

function renderWarningSummary(ctx: RenderContext, item: ActivityWarningItem): string | null {
  const line = renderWarningDetail(ctx, item);
  if (!line) {
    return null;
  }

  return item === 'usage' ? line.replace(/^Usage\s+/i, '') : line;
}

function renderToolSummary(tools: ToolEntry[], ctx: RenderContext): string | null {
  if (tools.length === 0) {
    return null;
  }

  const running = tools.filter(tool => tool.status === 'running').length;
  const errors = tools.filter(tool => tool.status === 'error').length;
  const icon = running > 0 ? yellow('◐') : errors > 0 ? yellow('⚠') : green('✓');
  const suffix = running > 0 ? ` ${labelValue(`(${running} running)`, ctx.config.colors)}` : '';
  return `${icon} ${labelTitle('Tools', ctx.config.colors)} ${labelValue(String(tools.length), ctx.config.colors)}${suffix}`;
}

function renderAgentSummary(agents: AgentEntry[], ctx: RenderContext): string | null {
  if (agents.length === 0) {
    return null;
  }

  const running = agents.filter(agent => agent.status === 'running').length;
  const icon = running > 0 ? yellow('◐') : green('✓');
  const suffix = running > 0 ? ` ${labelValue(`(${running} running)`, ctx.config.colors)}` : '';
  return `${icon} ${labelTitle('Agents', ctx.config.colors)} ${labelValue(String(agents.length), ctx.config.colors)}${suffix}`;
}

function renderTodoSummary(todos: TodoItem[], ctx: RenderContext): string | null {
  if (todos.length === 0) {
    return null;
  }

  const inProgress = todos.find(todo => todo.status === 'in_progress');
  const completed = todos.filter(todo => todo.status === 'completed').length;
  const progress = labelValue(`(${completed}/${todos.length})`, ctx.config.colors);

  if (inProgress) {
    return `${yellow('▸')} ${labelTitle(truncateText(inProgress.content, 36), ctx.config.colors)} ${progress}`;
  }

  if (completed === todos.length) {
    return `${green('✓')} ${labelTitle('Todos', ctx.config.colors)} ${progress}`;
  }

  return `${labelTitle('Todo', ctx.config.colors)} ${progress}`;
}

function withDisplay(ctx: RenderContext, display: Partial<RenderContext['config']['display']>): RenderContext {
  return {
    ...ctx,
    config: {
      ...ctx.config,
      display: {
        ...ctx.config.display,
        ...display,
      },
    },
  };
}

function shortToolName(name: string): string {
  return name.replace(/\bmcp__([a-z0-9-]+)__([a-zA-Z0-9_]+)\b/g, (_, server: string, tool: string) => `${serverToolAlias(server)}.${toolAlias(tool)}`);
}

function serverToolAlias(server: string): string {
  if (server === 'chrome-devtools') return 'chrome';
  return server.replace(/-mcp$|^mcp-/g, '').replace(/-devtools$/, '');
}

function toolAlias(tool: string): string {
  const aliases: Record<string, string> = {
    take_snapshot: 'snapshot',
    evaluate_script: 'eval',
    list_network_requests: 'network',
    get_network_request: 'request',
    list_console_messages: 'console',
    take_screenshot: 'screenshot',
  };
  return aliases[tool] ?? tool;
}

function truncateText(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
}

function visibleLength(value: string): number {
  return value.replace(ANSI_ESCAPE_GLOBAL, '').length;
}
