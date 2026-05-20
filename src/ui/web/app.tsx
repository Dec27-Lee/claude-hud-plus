import MarkdownIt from 'markdown-it';
import { useEffect, useMemo, useState } from 'preact/hooks';

type JsonObject = Record<string, unknown>;

type FieldSchema = {
  key: string;
  label: string;
  description?: string;
  configPath: string;
  group: string;
  ui: 'switch' | 'select' | 'number' | 'text' | 'color' | 'slider' | 'row-builder' | 'json';
  options?: Array<{ label: string; value: string | number | boolean }>;
  advanced?: boolean;
};

type RowItemMeta = {
  label: string;
  group: string;
  configPath: string;
  previewKind: 'part' | 'line';
  description?: string;
};

type SelectionState = {
  rowIndex: number;
  itemIndex: number;
  item: string;
} | null;

type Page = {
  id: string;
  title: string;
  description: string;
};

type DocumentKey = 'manual' | 'changelog';

type SearchResult = {
  kind: string;
  title: string;
  detail: string;
  pageId: string;
  targetId?: string;
};

type DiagnosticStatus = 'ok' | 'warning' | 'error' | 'info';
type DiagnosticScenarioId = 'not-visible' | 'not-updated' | 'preview-differs' | 'model-name' | 'width' | 'ccr';

type DiagnosticCheck = {
  id: string;
  category: string;
  scenarios: DiagnosticScenarioId[];
  status: DiagnosticStatus;
  title: string;
  summary: string;
  details: string[];
  suggestion?: string;
  action?: { label: string; type: string; confirmRequired?: boolean };
};

type DiagnosticsReport = {
  overall: {
    status: DiagnosticStatus;
    summary: string;
    counts: Record<DiagnosticStatus, number>;
  };
  scenarios: Array<{ id: DiagnosticScenarioId; title: string; description: string }>;
  checks: DiagnosticCheck[];
  raw: Record<string, unknown>;
};

type InspectorConditionalPaths = {
  enabledPath: string;
  paths: string[];
};

type InspectorSection = {
  title: string;
  description?: string;
  paths: string[];
  conditionalPaths?: InspectorConditionalPaths[];
  visibleWhenAny?: string[];
};

const pages: Page[] = [
  { id: 'builder', title: '布局编辑器', description: '拖拽组件到 HUD 行里，选中组件后在右侧调整细节。' },
  { id: 'diagnostics', title: '诊断', description: '查看 statusLine、CCR 和当前配置状态。' },
  { id: 'manual', title: '使用手册', description: '阅读 README.md 中的插件使用说明。' },
  { id: 'changelog', title: '更新日志', description: '查看 CHANGELOG.md 的版本变化记录。' },
  { id: 'backups', title: '备份', description: '查看配置备份。' },
  { id: 'maintenance', title: '维护者工具', description: '检查 registry 覆盖和同步风险。' },
];

const groupLabels: Record<string, string> = {
  core: '核心',
  project: '项目与 Git',
  tokens: 'Token',
  activity: '活动',
  resource: '资源告警',
  time: '时间',
  custom: '自定义',
};

const itemConfigPaths: Record<string, string[]> = {
  model: ['display.modelFormat', 'display.modelOverride'],
  contextBar: ['display.autocompactBuffer', 'display.contextWarningThreshold', 'display.contextCriticalThreshold'],
  contextValue: ['display.contextValue', 'display.autocompactBuffer', 'display.contextWarningThreshold', 'display.contextCriticalThreshold'],
  project: ['pathLevels'],
  git: ['gitStatus.showDirty', 'gitStatus.showAheadBehind', 'gitStatus.showFileStats', 'gitStatus.pushWarningThreshold', 'gitStatus.pushCriticalThreshold'],
  addedDirs: ['display.addedDirsLayout'],
  sessionTokens: [],
  usage: ['display.usageValue', 'display.usageBarEnabled', 'display.usageCompact', 'display.showResetLabel', 'display.usageThreshold', 'display.sevenDayThreshold', 'display.timeFormat'],
  promptCache: ['display.promptCacheTtlSeconds'],
  memory: [],
  environment: ['display.showConfigCounts', 'display.showOutputStyle', 'display.environmentThreshold'],
  tools: [],
  agents: [],
  todos: [],
  activity: [
    'activityLine.mode',
    'activityLine.maxWidthRatio',
    'activityLine.toolNameFormat',
    'activityLine.items.todos',
    'activityLine.items.agents',
    'activityLine.items.tools',
    'activityLine.items.sessionTime',
    'activityLine.warnings.usage',
    'display.usageValue',
    'display.usageBarEnabled',
    'display.usageCompact',
    'display.showResetLabel',
    'display.usageThreshold',
    'display.sevenDayThreshold',
    'display.timeFormat',
    'activityLine.warnings.memory',
    'activityLine.warnings.environment',
    'display.showConfigCounts',
    'display.showOutputStyle',
    'display.environmentThreshold',
    'activityLine.warnings.promptCache',
    'display.promptCacheTtlSeconds',
  ],
  sessionTime: ['display.showSessionStartDate', 'display.showLastResponseAt'],
  customLine: ['display.customLine'],
};

const itemColorPaths: Record<string, string[]> = {
  model: ['colors.model'],
  contextBar: ['colors.context', 'colors.warning', 'colors.critical', 'colors.contextBands', 'colors.barFilled', 'colors.barEmpty'],
  contextValue: ['colors.context', 'colors.warning', 'colors.critical', 'colors.contextBands'],
  project: ['colors.project'],
  git: ['colors.git', 'colors.gitBranch', 'colors.warning', 'colors.critical'],
  addedDirs: ['colors.label'],
  sessionTokens: ['colors.label'],
  usage: ['colors.usage', 'colors.usageWarning', 'colors.critical', 'colors.label', 'colors.usageBands', 'colors.barFilled', 'colors.barEmpty'],
  promptCache: ['colors.label', 'colors.context', 'colors.warning'],
  memory: ['colors.usage', 'colors.usageWarning', 'colors.critical', 'colors.label', 'colors.usageBands', 'colors.barFilled', 'colors.barEmpty'],
  environment: ['colors.label'],
  tools: ['colors.label'],
  agents: ['colors.label'],
  todos: ['colors.label'],
  activity: ['colors.label', 'colors.context', 'colors.usage', 'colors.usageWarning', 'colors.warning', 'colors.critical', 'colors.usageBands', 'colors.barFilled', 'colors.barEmpty'],
  sessionTime: ['colors.label'],
  customLine: ['colors.custom'],
};

const rowPresenceFieldPaths: Record<string, string[]> = {
  model: ['display.showModel'],
  contextBar: ['display.showContextBar'],
  project: ['display.showProject'],
  addedDirs: ['display.showAddedDirs'],
  git: ['gitStatus.enabled'],
  sessionTokens: ['display.showSessionTokens'],
  usage: ['display.showUsage'],
  promptCache: ['display.showPromptCache'],
  memory: ['display.showMemoryUsage'],
  tools: ['display.showTools'],
  agents: ['display.showAgents'],
  todos: ['display.showTodos'],
};

const activityInspectorSections: InspectorSection[] = [
  {
    title: '组合行行为',
    description: '控制 activity 这一整行如何在空间不足时展示。',
    paths: ['activityLine.mode', 'activityLine.maxWidthRatio'],
  },
  {
    title: '活动项',
    description: '控制组合行里显示哪些实时活动；关闭某项后只保留开关本身。',
    paths: ['activityLine.items.todos', 'activityLine.items.agents', 'activityLine.items.tools', 'activityLine.items.sessionTime'],
    conditionalPaths: [{ enabledPath: 'activityLine.items.tools', paths: ['activityLine.toolNameFormat'] }],
  },
  {
    title: '用量告警模块',
    description: '先决定是否在 activity 中显示 usage，开启后再调整 usage 展示。',
    paths: ['activityLine.warnings.usage'],
    conditionalPaths: [{
      enabledPath: 'activityLine.warnings.usage',
      paths: ['display.usageValue', 'display.usageBarEnabled', 'display.usageCompact', 'display.showResetLabel', 'display.usageThreshold', 'display.sevenDayThreshold', 'display.timeFormat'],
    }],
  },
  {
    title: '内存告警模块',
    description: '控制 activity 中是否显示内存告警。',
    paths: ['activityLine.warnings.memory'],
  },
  {
    title: '环境信息模块',
    description: '开启后配置 CLAUDE.md、规则、MCP、hooks 和输出风格信息。',
    paths: ['activityLine.warnings.environment'],
    conditionalPaths: [{ enabledPath: 'activityLine.warnings.environment', paths: ['display.showConfigCounts', 'display.showOutputStyle', 'display.environmentThreshold'] }],
  },
  {
    title: 'Prompt Cache 模块',
    description: '开启后配置提示缓存倒计时及 TTL。',
    paths: ['activityLine.warnings.promptCache'],
    conditionalPaths: [{ enabledPath: 'activityLine.warnings.promptCache', paths: ['display.promptCacheTtlSeconds'] }],
  },
  {
    title: '活动项视觉',
    description: '影响 todos、agents、tools、sessionTime 等活动项里的辅助文字。',
    paths: ['colors.label'],
    visibleWhenAny: ['activityLine.items.todos', 'activityLine.items.agents', 'activityLine.items.tools', 'activityLine.items.sessionTime'],
  },
  {
    title: '用量 / 内存视觉',
    description: '只在 usage 或 memory 模块开启时显示。',
    paths: ['colors.usage', 'colors.usageWarning', 'colors.critical', 'colors.usageBands', 'colors.barFilled', 'colors.barEmpty'],
    visibleWhenAny: ['activityLine.warnings.usage', 'activityLine.warnings.memory'],
  },
  {
    title: '环境信息视觉',
    description: '只在 environment 模块开启时显示。',
    paths: ['colors.label'],
    visibleWhenAny: ['activityLine.warnings.environment'],
  },
  {
    title: 'Prompt Cache 视觉',
    description: '只在 promptCache 模块开启时显示。',
    paths: ['colors.label', 'colors.context', 'colors.warning'],
    visibleWhenAny: ['activityLine.warnings.promptCache'],
  },
];

function tokenFromUrl(): string {
  return new URLSearchParams(window.location.search).get('token') || '';
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as JsonObject)[key];
  }, source);
}

function hasPath(source: unknown, path: string): boolean {
  let cursor = source;
  for (const key of path.split('.')) {
    if (!cursor || typeof cursor !== 'object' || !(key in cursor)) return false;
    cursor = (cursor as JsonObject)[key];
  }
  return true;
}

function getFieldValue(draft: JsonObject, effectiveConfig: JsonObject, path: string): unknown {
  return hasPath(draft, path) ? getPath(draft, path) : getPath(effectiveConfig, path);
}

function setPath(source: JsonObject, path: string, value: unknown): JsonObject {
  const next = clone(source);
  const parts = path.split('.');
  let cursor: JsonObject = next;
  for (const part of parts.slice(0, -1)) {
    if (!cursor[part] || typeof cursor[part] !== 'object' || Array.isArray(cursor[part])) {
      cursor[part] = {};
    }
    cursor = cursor[part] as JsonObject;
  }
  cursor[parts[parts.length - 1]] = value;
  return next;
}

function currentRows(draft: JsonObject): string[][] {
  const rows = draft.rows;
  return Array.isArray(rows) && rows.every(row => Array.isArray(row))
    ? rows.map(row => row.filter(item => typeof item === 'string')) as string[][]
    : [];
}

function setRows(draft: JsonObject, rows: string[][]): JsonObject {
  let next = { ...clone(draft), rows };
  const presentItems = new Set(rows.flat());
  for (const item of presentItems) {
    for (const path of rowPresenceFieldPaths[item] ?? []) {
      next = setPath(next, path, true);
    }
  }
  return next;
}

function normalizeRowPresence(draft: JsonObject): JsonObject {
  return Array.isArray(draft.rows) ? setRows(draft, currentRows(draft)) : draft;
}

function measurePreviewColumns(draft?: JsonObject): number {
  const configuredMaxWidth = draft ? getPath(draft, 'maxWidth') : null;
  if (typeof configuredMaxWidth === 'number' && Number.isFinite(configuredMaxWidth) && configuredMaxWidth > 0) {
    return Math.floor(configuredMaxWidth);
  }

  const pre = document.querySelector('.colored-preview .ansi-preview');
  if (!(pre instanceof HTMLElement)) return 140;
  const style = window.getComputedStyle(pre);
  const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const contentWidth = Math.max(1, pre.clientWidth - horizontalPadding);
  const probe = document.createElement('span');
  probe.textContent = '0'.repeat(100);
  probe.style.position = 'fixed';
  probe.style.visibility = 'hidden';
  probe.style.whiteSpace = 'pre';
  probe.style.font = style.font;
  document.body.appendChild(probe);
  const charWidth = probe.getBoundingClientRect().width / 100;
  probe.remove();
  return Math.max(20, Math.floor(contentWidth / Math.max(charWidth, 1)));
}

function fieldsByPath(fields: FieldSchema[], paths: string[]): FieldSchema[] {
  const byPath = new Map(fields.map(field => [field.configPath, field]));
  return paths.flatMap(path => {
    const field = byPath.get(path);
    return field ? [field] : [];
  });
}

function fieldsForItem(item: string, fields: FieldSchema[]): FieldSchema[] {
  return fieldsByPath(fields, [...(itemConfigPaths[item] ?? []), ...(itemColorPaths[item] ?? [])]);
}

function isEnabled(draft: JsonObject, effectiveConfig: JsonObject, path: string): boolean {
  return Boolean(getFieldValue(draft, effectiveConfig, path));
}

function sectionsForItem(item: string, fields: FieldSchema[], draft: JsonObject, effectiveConfig: JsonObject): Array<{ title: string; description: string; fields: FieldSchema[] }> {
  if (item === 'activity') {
    return activityInspectorSections
      .filter(section => !section.visibleWhenAny || section.visibleWhenAny.some(path => isEnabled(draft, effectiveConfig, path)))
      .map(section => {
        const visiblePaths = [
          ...section.paths,
          ...(section.conditionalPaths ?? []).flatMap(group => isEnabled(draft, effectiveConfig, group.enabledPath) ? group.paths : []),
        ];
        return { ...section, fields: fieldsByPath(fields, visiblePaths) };
      })
      .filter(section => section.fields.length > 0);
  }
  const contentFields = fieldsByPath(fields, itemConfigPaths[item] ?? []);
  const visualFields = fieldsByPath(fields, itemColorPaths[item] ?? []);
  return [
    { title: '内容参数', description: '控制这个组件自身的显示内容和格式。', fields: contentFields },
    { title: '视觉样式', description: '控制这个组件相关的颜色和符号。', fields: visualFields },
  ].filter(section => section.fields.length > 0);
}

function textMatches(query: string, values: Array<string | undefined>): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return false;
  return values.some(value => value?.toLowerCase().includes(normalized));
}

function excerptFor(content: string, query: string): string {
  const normalized = query.trim().toLowerCase();
  const index = content.toLowerCase().indexOf(normalized);
  if (index < 0) return content.split('\n').find(line => line.trim())?.trim().slice(0, 120) ?? '';
  const start = Math.max(0, index - 48);
  const end = Math.min(content.length, index + normalized.length + 72);
  return `${start > 0 ? '…' : ''}${content.slice(start, end).replace(/\s+/g, ' ').trim()}${end < content.length ? '…' : ''}`;
}

function nearestHeadingIdForQuery(content: string, query: string): string | undefined {
  const normalized = query.trim().toLowerCase();
  let lastHeading: MarkdownHeading | undefined;
  for (const [index, line] of content.replace(/\r\n/g, '\n').split('\n').entries()) {
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const text = headingMatch[2].replace(/[`*_~\[\]]/g, '').trim();
      lastHeading = { level: headingMatch[1].length, text, id: slugify(text, index) };
    }
    if (line.toLowerCase().includes(normalized)) {
      return lastHeading?.id;
    }
  }
  return undefined;
}

function searchDocument(content: string, query: string, pageId: DocumentKey, kind: string, documentTitle: string): SearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized || !content) return [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const results: SearchResult[] = [];
  let currentHeading: MarkdownHeading | undefined;
  for (const [index, line] of lines.entries()) {
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const text = headingMatch[2].replace(/[`*_~\[\]]/g, '').trim();
      currentHeading = { level: headingMatch[1].length, text, id: slugify(text, index) };
    }
    if (!line.toLowerCase().includes(normalized)) continue;
    const title = currentHeading ? `${documentTitle} / ${currentHeading.text}` : documentTitle;
    results.push({
      kind,
      title,
      detail: excerptFor(line, query) || line.trim(),
      pageId,
      targetId: currentHeading?.id,
    });
    if (results.length >= 6) break;
  }
  return results;
}

function buildSearchResults(query: string, documents: Record<DocumentKey, string>): SearchResult[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return [
    ...searchDocument(documents.manual, trimmed, 'manual', '手册', '使用手册'),
    ...searchDocument(documents.changelog, trimmed, 'changelog', '日志', '更新日志'),
  ].slice(0, 10);
}

export function App() {
  const token = useMemo(tokenFromUrl, []);
  const [active, setActive] = useState('builder');
  const [fields, setFields] = useState<FieldSchema[]>([]);
  const [rowItems, setRowItems] = useState<Record<string, RowItemMeta>>({});
  const [overview, setOverview] = useState<JsonObject | null>(null);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsReport | null>(null);
  const [draft, setDraft] = useState<JsonObject>({});
  const [effectiveConfig, setEffectiveConfig] = useState<JsonObject>({});
  const [jsonText, setJsonText] = useState('{}');
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [message, setMessage] = useState('正在加载...');
  const [error, setError] = useState('');
  const [selection, setSelection] = useState<SelectionState>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingSearchResult, setPendingSearchResult] = useState<SearchResult | null>(null);
  const [documents, setDocuments] = useState<Record<DocumentKey, string>>({ manual: '', changelog: '' });
  const searchResults = useMemo(() => buildSearchResults(searchQuery, documents), [searchQuery, documents]);

  async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${token}`);
    if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
    const res = await fetch(path, { ...init, headers });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error(data?.error || res.statusText);
    return data as T;
  }

  async function reload() {
    setError('');
    const [overviewData, diagnosticsData, fieldsData, rowData, rawData, effectiveData, manualData, changelogData] = await Promise.all([
      api<JsonObject>('/api/overview'),
      api<DiagnosticsReport>('/api/diagnostics'),
      api<FieldSchema[]>('/api/registry/fields'),
      api<Record<string, RowItemMeta>>('/api/registry/row-items'),
      api<{ rawObject: JsonObject | null; parseError: string | null }>('/api/config/raw'),
      api<{ config: JsonObject }>('/api/config/effective'),
      api<{ content: string }>('/api/docs/readme'),
      api<{ content: string }>('/api/docs/changelog'),
    ]);
    const loadedDraft = rawData.rawObject && Object.keys(rawData.rawObject).length > 0 ? rawData.rawObject : effectiveData.config;
    const nextDraft = normalizeRowPresence(loadedDraft);
    setOverview(overviewData);
    setDiagnostics(diagnosticsData);
    setFields(fieldsData);
    setRowItems(rowData);
    setEffectiveConfig(effectiveData.config);
    setDocuments({ manual: manualData.content, changelog: changelogData.content });
    setDraft(nextDraft);
    setJsonText(JSON.stringify(nextDraft, null, 2));
    setSelection(null);
    setMessage(rawData.parseError ? `当前 JSON 有错误：${rawData.parseError}` : '已加载当前配置。');
    await refreshPreview(nextDraft);
  }

  async function refreshPreview(nextDraft = draft) {
    const result = await api<{ html: string }>('/api/config/preview', {
      method: 'POST',
      body: JSON.stringify({ config: nextDraft, terminalWidth: measurePreviewColumns(nextDraft) }),
    });
    setPreviewHtml(result.html);
  }

  async function save() {
    try {
      setError('');
      const nextDraft = draft;
      const saved = await api<{ diff: { semantic: string[] } }>('/api/config/save', {
        method: 'POST',
        body: JSON.stringify({ draft: nextDraft, confirm: true }),
      });
      setDraft(nextDraft);
      setJsonText(JSON.stringify(nextDraft, null, 2));
      setMessage(`已保存配置。\n${saved.diff.semantic.join('\n') || '没有语义变化。'}`);
      await reload();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    }
  }

  function updateDraft(nextDraft: JsonObject, nextSelection = selection) {
    setDraft(nextDraft);
    setJsonText(JSON.stringify(nextDraft, null, 2));
    setSelection(nextSelection);
    void refreshPreview(nextDraft).catch(err => setError(err instanceof Error ? err.message : String(err)));
  }

  function updateField(field: FieldSchema, value: unknown) {
    let nextValue = value;
    if (field.ui === 'number' || field.ui === 'slider') nextValue = value === '' ? null : Number(value);
    if (field.ui === 'json' || field.ui === 'row-builder') {
      try {
        nextValue = JSON.parse(String(value));
      } catch {
        return;
      }
    }
    updateDraft(setPath(draft, field.configPath, nextValue));
  }

  function openSearchResult(result: SearchResult) {
    setPendingSearchResult(result);
    setActive(result.pageId);
    setSearchQuery('');
  }

  function applyJsonDraft() {
    try {
      const nextDraft = normalizeRowPresence(JSON.parse(jsonText) as JsonObject);
      setError('');
      updateDraft(nextDraft, null);
      setJsonModalOpen(false);
      setMessage('已应用 JSON 到当前草稿，保存配置后写入文件。');
    } catch (jsonError) {
      setError(jsonError instanceof Error ? jsonError.message : String(jsonError));
    }
  }

  function addRow() {
    updateDraft(setRows(draft, [...currentRows(draft), []]));
  }

  function removeRow(rowIndex: number) {
    const rows = currentRows(draft).filter((_, index) => index !== rowIndex);
    updateDraft(setRows(draft, rows), null);
  }

  function removeItem(rowIndex: number, itemIndex: number) {
    const rows = currentRows(draft);
    rows[rowIndex] = rows[rowIndex].filter((_, index) => index !== itemIndex);
    updateDraft(setRows(draft, rows), null);
  }

  function moveItem(rowIndex: number, itemIndex: number, direction: -1 | 1) {
    const rows = currentRows(draft);
    const nextIndex = itemIndex + direction;
    if (nextIndex < 0 || nextIndex >= rows[rowIndex].length) return;
    const row = [...rows[rowIndex]];
    [row[itemIndex], row[nextIndex]] = [row[nextIndex], row[itemIndex]];
    rows[rowIndex] = row;
    updateDraft(setRows(draft, rows), { rowIndex, itemIndex: nextIndex, item: row[nextIndex] });
  }

  function dragPayload(event: DragEvent): { item: string; fromRow?: number; fromIndex?: number } | null {
    const raw = event.dataTransfer?.getData('application/json');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed.item === 'string' ? parsed : null;
    } catch {
      return null;
    }
  }

  function dropIntoRow(event: DragEvent, rowIndex: number, beforeIndex?: number) {
    event.preventDefault();
    const payload = dragPayload(event);
    if (!payload) return;
    const rows = currentRows(draft);
    let insertIndex = beforeIndex ?? rows[rowIndex].length;
    if (typeof payload.fromRow === 'number' && typeof payload.fromIndex === 'number') {
      const [removed] = rows[payload.fromRow].splice(payload.fromIndex, 1);
      if (payload.fromRow === rowIndex && payload.fromIndex < insertIndex) insertIndex -= 1;
      rows[rowIndex].splice(Math.max(0, insertIndex), 0, removed);
    } else {
      if (rows.flat().includes(payload.item)) {
        setMessage('这个组件已经在布局中。请先从当前行移除，再从左侧重新添加。');
        return;
      }
      rows[rowIndex].splice(insertIndex, 0, payload.item);
    }
    updateDraft(setRows(draft, rows), { rowIndex, itemIndex: insertIndex, item: payload.item });
  }

  useEffect(() => {
    reload().catch(err => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  useEffect(() => {
    if (!pendingSearchResult) return;
    if (active !== pendingSearchResult.pageId) return;
    const result = pendingSearchResult;
    const timer = window.setTimeout(() => {
      const main = document.querySelector('.main');
      if (result.targetId) {
        const target = document.getElementById(result.targetId);
        if (target instanceof HTMLElement && main instanceof HTMLElement) {
          const targetTop = target.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
          main.scrollTo({ top: Math.max(0, targetTop - 16), behavior: 'smooth' });
        }
      } else if (main instanceof HTMLElement) {
        main.scrollTo({ top: 0, behavior: 'smooth' });
      }
      setPendingSearchResult(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [active, pendingSearchResult]);

  useEffect(() => {
    if (active !== 'builder') return;
    const target = document.querySelector('.preview-hero');
    if (!(target instanceof HTMLElement)) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        refreshPreview().catch(err => setError(err instanceof Error ? err.message : String(err)));
      }, 120);
    };
    const observer = new ResizeObserver(scheduleRefresh);
    observer.observe(target);
    window.addEventListener('resize', scheduleRefresh);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener('resize', scheduleRefresh);
    };
  }, [active, draft]);

  return (
    <div class="app-shell">
      <main class={active === 'builder' ? 'main builder-main' : 'main'}>
        <div class="topbar">
          <div class="brand-card topbar-brand">
            <span class="brand-mark">HUD+</span>
            <div>
              <h1>Claude HUD Plus</h1>
              <p>本地配置控制台</p>
            </div>
          </div>
          <GlobalSearch
            query={searchQuery}
            results={searchResults}
            setQuery={setSearchQuery}
            openResult={openSearchResult}
          />
          <div class="nav topnav">
            {pages.map(page => <button class={active === page.id ? 'active' : ''} onClick={() => setActive(page.id)}>{page.title}</button>)}
          </div>
          <div class="actions">
            <button class="ghost" onClick={() => { setJsonText(JSON.stringify(draft, null, 2)); setJsonModalOpen(true); }}>查看 JSON</button>
          </div>
        </div>
        {error && <div class="status error">{error}</div>}

        {active === 'builder' && <BuilderPage
          draft={draft}
          effectiveConfig={effectiveConfig}
          fields={fields}
          rowItems={rowItems}
          previewHtml={previewHtml}
          selection={selection}
          setSelection={setSelection}
          updateField={updateField}
          addRow={addRow}
          removeRow={removeRow}
          removeItem={removeItem}
          moveItem={moveItem}
          dropIntoRow={dropIntoRow}
          refreshPreview={() => refreshPreview()}
          save={save}
        />}
        {active === 'diagnostics' && <DiagnosticsPage report={diagnostics} openJson={() => { setJsonText(JSON.stringify(draft, null, 2)); setJsonModalOpen(true); }} />}
        {active === 'manual' && <DocumentPage title="使用手册" content={documents.manual} />}
        {active === 'changelog' && <DocumentPage title="更新日志" content={documents.changelog} />}
        {active === 'backups' && <BackupsPage api={api} endpoint="/api/backups" />}
        {active === 'maintenance' && <Maintenance checks={(overview?.maintenance as unknown[]) ?? []} />}
      </main>

      {jsonModalOpen && <div class="modal-backdrop" onClick={() => setJsonModalOpen(false)}>
        <section class="modal" onClick={event => event.stopPropagation()}>
          <div class="modal-head">
            <div>
              <h3>当前配置 JSON</h3>
              <p>这里编辑的是当前草稿；点击“应用到草稿”后再保存配置才会写入文件。</p>
            </div>
            <button class="text-button" onClick={() => setJsonModalOpen(false)}>关闭</button>
          </div>
          <textarea class="json-editor modal-json-editor" value={jsonText} onInput={event => setJsonText((event.currentTarget as HTMLTextAreaElement).value)} />
          <div class="modal-actions">
            <button class="ghost" onClick={() => setJsonText(JSON.stringify(draft, null, 2))}>恢复当前草稿</button>
            <button class="primary" onClick={() => applyJsonDraft()}>应用到草稿</button>
          </div>
        </section>
      </div>}
    </div>
  );
}

function BuilderPage(props: {
  draft: JsonObject;
  effectiveConfig: JsonObject;
  fields: FieldSchema[];
  rowItems: Record<string, RowItemMeta>;
  previewHtml: string;
  selection: SelectionState;
  setSelection: (selection: SelectionState) => void;
  updateField: (field: FieldSchema, value: unknown) => void;
  addRow: () => void;
  removeRow: (rowIndex: number) => void;
  removeItem: (rowIndex: number, itemIndex: number) => void;
  moveItem: (rowIndex: number, itemIndex: number, direction: -1 | 1) => void;
  dropIntoRow: (event: DragEvent, rowIndex: number, beforeIndex?: number) => void;
  refreshPreview: () => void;
  save: () => void;
}) {
  const rows = currentRows(props.draft);
  const usedItems = new Set(rows.flat());
  const selectedMeta = props.selection ? props.rowItems[props.selection.item] : null;
  const selectedSections = props.selection ? sectionsForItem(props.selection.item, props.fields, props.draft, props.effectiveConfig) : [];
  const rowOverflow = props.fields.find(field => field.configPath === 'rowOverflow');
  const maxWidth = props.fields.find(field => field.configPath === 'maxWidth');

  return <div class="builder-page">
    <section class="preview-hero">
      <div class="preview-toolbar">
        <div>
          <span class="eyebrow">实时预览</span>
          <h3>真实 HUD 输出</h3>
        </div>
        <button class="ghost" onClick={() => props.refreshPreview()}>刷新预览</button>
      </div>
      {props.previewHtml
        ? <div class="colored-preview" dangerouslySetInnerHTML={{ __html: props.previewHtml }} />
        : <div class="colored-preview"><pre class="ansi-preview">暂无预览</pre></div>}
    </section>

    <div class="builder-grid">
      <section class="panel palette-panel">
        <PanelHeader title="组件库" />
        <div class="panel-scroll">
          {Object.entries(groupLabels).map(([group, label]) => {
            const items = Object.entries(props.rowItems).filter(([key, item]) => item.group === group && !usedItems.has(key));
            if (items.length === 0) return null;
            return <div class="palette-group">
              <h4>{label}</h4>
              <div class="palette-list">
                {items.map(([key, item]) => <button
                  class="component-card"
                  draggable
                  onDragStart={event => event.dataTransfer?.setData('application/json', JSON.stringify({ item: key }))}
                  onClick={() => props.setSelection(null)}
                >
                  <strong>{item.label}</strong>
                  <span>{key}</span>
                </button>)}
              </div>
            </div>;
          })}
        </div>
      </section>

      <section class="panel canvas-panel">
        <div class="panel-header panel-header-actions">
          <div>
            <h3>行布局</h3>
          </div>
          <button class="primary save-in-canvas" onClick={() => props.save()}>保存配置</button>
        </div>
        <div class="panel-scroll">
          <div class="quick-fields">
            {[rowOverflow, maxWidth].filter(Boolean).map(field => <FieldControl field={field!} value={getFieldValue(props.draft, props.effectiveConfig, field!.configPath)} updateField={props.updateField} compact />)}
          </div>
          <div class="rows-canvas">
            {rows.map((row, rowIndex) => <div
              class="hud-row"
              onDragOver={event => event.preventDefault()}
              onDrop={event => props.dropIntoRow(event, rowIndex)}
            >
              <div class="row-head">
                <span>第 {rowIndex + 1} 行</span>
                <button class="text-button danger-text" onClick={() => props.removeRow(rowIndex)}>删除行</button>
              </div>
              <div class="row-dropzone">
                {row.length === 0 && <div class="empty-row">拖入组件到这一行</div>}
                {row.map((item, itemIndex) => {
                  const meta = props.rowItems[item];
                  const selected = props.selection?.rowIndex === rowIndex && props.selection.itemIndex === itemIndex;
                  return <div
                    class={selected ? 'row-chip selected' : 'row-chip'}
                    draggable
                    onDragStart={event => event.dataTransfer?.setData('application/json', JSON.stringify({ item, fromRow: rowIndex, fromIndex: itemIndex }))}
                    onDragOver={event => event.preventDefault()}
                    onDrop={event => props.dropIntoRow(event, rowIndex, itemIndex)}
                    onClick={() => props.setSelection({ rowIndex, itemIndex, item })}
                  >
                    <span>{meta?.label ?? item}</span>
                    <div class="chip-actions">
                      <button onClick={event => { event.stopPropagation(); props.moveItem(rowIndex, itemIndex, -1); }}>←</button>
                      <button onClick={event => { event.stopPropagation(); props.moveItem(rowIndex, itemIndex, 1); }}>→</button>
                      <button onClick={event => { event.stopPropagation(); props.removeItem(rowIndex, itemIndex); }}>×</button>
                    </div>
                  </div>;
                })}
              </div>
            </div>)}
          </div>
          <button class="add-row" onClick={() => props.addRow()}>+ 新增一行</button>
        </div>
      </section>

      <section class="panel inspector-panel">
        <PanelHeader title="组件详情" />
        <div class="panel-scroll">
          {!props.selection && <div class="empty-inspector">未选中组件。点击行布局中的组件查看详情。</div>}
          {props.selection && selectedMeta && <div>
            <div class="selected-title">
              <strong>{selectedMeta.label}</strong>
              <span>{groupLabels[selectedMeta.group] ?? selectedMeta.group}</span>
            </div>
            {selectedSections.length === 0
              ? <div class="empty-inspector">这个组件没有可视化参数，可通过原始 JSON 调整。</div>
              : <div class="inspector-sections">{selectedSections.map(section => <div class="inspector-section">
                <div class="inspector-section-head">
                  <strong>{section.title}</strong>
                  {section.description && <p>{section.description}</p>}
                </div>
                <div class="inspector-fields">{section.fields.map(field => <FieldControl field={field} value={getFieldValue(props.draft, props.effectiveConfig, field.configPath)} updateField={props.updateField} />)}</div>
              </div>)}</div>}
          </div>}
        </div>
      </section>
    </div>
  </div>;
}

function PanelHeader(props: { title: string; description?: string }) {
  return <div class="panel-header"><h3>{props.title}</h3>{props.description && <p>{props.description}</p>}</div>;
}

function FieldControl(props: { field: FieldSchema; value: unknown; updateField: (field: FieldSchema, value: unknown) => void; compact?: boolean }) {
  const { field, value } = props;
  let control = null;
  if (field.ui === 'switch') {
    const checked = Boolean(value);
    control = <button type="button" class={checked ? 'switch-button active' : 'switch-button'} aria-pressed={checked} onClick={() => props.updateField(field, !checked)}><span /></button>;
  } else if (field.ui === 'select') {
    control = <select value={String(value ?? '')} onInput={event => {
      const selected = (event.currentTarget as HTMLSelectElement).value;
      const option = field.options?.find(item => String(item.value) === selected);
      props.updateField(field, option ? option.value : selected);
    }}>{field.options?.map(option => <option value={String(option.value)}>{option.label}</option>)}</select>;
  } else if (field.ui === 'color') {
    const textValue = String(value ?? '');
    const isHex = /^#[0-9a-fA-F]{6}$/.test(textValue);
    control = <div class="color-control">
      <input class="input" value={textValue} placeholder="dim / cyan / #38bdf8 / 208" onInput={event => props.updateField(field, (event.currentTarget as HTMLInputElement).value)} />
      <input type="color" value={isHex ? textValue : '#38bdf8'} onInput={event => props.updateField(field, (event.currentTarget as HTMLInputElement).value)} />
    </div>;
  } else if (field.ui === 'json' || field.ui === 'row-builder') {
    control = <textarea value={JSON.stringify(value ?? null, null, 2)} onInput={event => props.updateField(field, (event.currentTarget as HTMLTextAreaElement).value)} />;
  } else {
    control = <input class="input" type={field.ui === 'number' || field.ui === 'slider' ? 'number' : 'text'} value={String(value ?? '')} onInput={event => props.updateField(field, (event.currentTarget as HTMLInputElement).value)} />;
  }
  return <div class={props.compact ? 'field compact' : 'field'}><label>{field.label}{field.advanced && <span class="badge">高级</span>}</label>{field.description && <p class="field-description">{field.description}</p>}{control}</div>;
}

const diagnosticLabels: Record<DiagnosticStatus, string> = {
  ok: '正常',
  warning: '注意',
  error: '需处理',
  info: '信息',
};

const diagnosticCategoryLabels: Record<string, string> = {
  statusline: 'statusLine 链路',
  config: '配置文件',
  render: '渲染检查',
  terminal: '终端宽度',
  ccr: 'CCR / 模型',
};

function worstDiagnosticStatus(checks: DiagnosticCheck[]): DiagnosticStatus {
  const order: DiagnosticStatus[] = ['ok', 'info', 'warning', 'error'];
  return checks.reduce<DiagnosticStatus>((worst, check) => order.indexOf(check.status) > order.indexOf(worst) ? check.status : worst, 'ok');
}

function scenarioConclusion(checks: DiagnosticCheck[]): string {
  const worst = worstDiagnosticStatus(checks);
  if (worst === 'error') return '这个现象下存在明确阻塞项，建议先处理标记为“需处理”的步骤。';
  if (worst === 'warning') return '没有发现明确阻塞，但存在可能导致体验异常的注意项。';
  return '相关链路没有发现明显异常，可以结合实际现象继续查看高级信息。';
}

function DiagnosticsPage(props: { report: DiagnosticsReport | null; openJson: () => void }) {
  const [scenario, setScenario] = useState<DiagnosticScenarioId | null>(null);
  const [showAllChecks, setShowAllChecks] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  if (!props.report) return <section class="panel full-panel">正在加载诊断报告...</section>;

  const realIssues = props.report.checks.filter(check => check.status === 'error' || check.status === 'warning');
  const selectedScenario = scenario ? props.report.scenarios.find(item => item.id === scenario) ?? null : null;
  const scenarioChecks = selectedScenario ? props.report.checks.filter(check => check.scenarios.includes(selectedScenario.id)) : [];
  const scenarioWorst = worstDiagnosticStatus(scenarioChecks);
  const allGrouped = props.report.checks.reduce<Record<string, DiagnosticCheck[]>>((result, check) => {
    result[check.category] = [...(result[check.category] ?? []), check];
    return result;
  }, {});

  return <div class="diagnostics-page">
    <section class={`diagnostics-hero status-${props.report.overall.status}`}>
      <div>
        <span class="eyebrow">诊断概览</span>
        <h2>{realIssues.length > 0 ? '发现可能影响 HUD 的问题' : '未发现明显阻塞问题'}</h2>
        <p>{realIssues.length > 0 ? '优先处理下方实际检测到的异常。' : '没有检测到阻塞项；如仍有异常，可选择具体现象继续排查。'}</p>
      </div>
      <div class="diagnostic-scorecards">
        {(['error', 'warning', 'ok', 'info'] as DiagnosticStatus[]).map(status => <div class={`score-card status-${status}`}>
          <strong>{props.report!.overall.counts[status]}</strong>
          <span>{diagnosticLabels[status]}</span>
        </div>)}
      </div>
    </section>

    {!selectedScenario && <>
      <section class="panel detected-issues-panel">
        <div class="scenario-heading">
          <span class="eyebrow">实际发现</span>
          <h3>当前检测结果</h3>
        </div>
        {realIssues.length === 0
          ? <div class="empty-diagnostics-state">
            <strong>当前没有发现需要立即处理的问题。</strong>
            <span>如果你仍然看到异常，请选择下方最接近的现象继续排查。</span>
          </div>
          : <div class="diagnostic-checks important-checks">{realIssues.map(check => <DiagnosticCheckCard check={check} openJson={props.openJson} />)}</div>}
      </section>

      <section class="scenario-section">
        <div class="scenario-heading">
          <span class="eyebrow">排查入口</span>
          <h3>你现在遇到的现象是什么？</h3>
        </div>
        <div class="scenario-panel issue-entry-panel">
          {props.report.scenarios.map(item => <button onClick={() => setScenario(item.id)}>
            <small>我要排查</small>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>)}
        </div>
      </section>
    </>}

    {selectedScenario && <section class="panel guided-diagnostic">
      <div class="guided-head">
        <button class="text-button" onClick={() => setScenario(null)}>← 返回诊断首页</button>
        <span class={`guided-status status-${scenarioWorst}`}>{diagnosticLabels[scenarioWorst]}</span>
      </div>
      <div class="scenario-heading">
        <span class="eyebrow">分步排查</span>
        <h3>{selectedScenario.title}</h3>
      </div>
      <div class={`scenario-conclusion status-${scenarioWorst}`}>{scenarioConclusion(scenarioChecks)}</div>
      <section class="diagnostic-flow">
        <span>Claude Code</span><b>→</b><span>settings.json</span><b>→</b><span>wrapper</span><b>→</b><span>config.json</span><b>→</b><span>render</span><b>→</b><span>terminal</span>
      </section>
      <div class="diagnostic-steps">
        {scenarioChecks.map((check, index) => <article class={`diagnostic-step status-${check.status}`}>
          <div class="step-index">{index + 1}</div>
          <DiagnosticCheckCard check={check} openJson={props.openJson} />
        </article>)}
      </div>
    </section>}

    <section class="panel full-panel advanced-diagnostics">
      <button class="text-button" onClick={() => setShowAllChecks(!showAllChecks)}>{showAllChecks ? '隐藏完整检查项' : '显示完整检查项'}</button>
      {showAllChecks && <div class="diagnostic-groups">
        {Object.entries(allGrouped).map(([category, checks]) => <section class="diagnostic-group-lite">
          <PanelHeader title={diagnosticCategoryLabels[category] ?? category} />
          <div class="diagnostic-checks">{checks.map(check => <DiagnosticCheckCard check={check} openJson={props.openJson} />)}</div>
        </section>)}
      </div>}
      <button class="text-button" onClick={() => setShowRaw(!showRaw)}>{showRaw ? '隐藏原始诊断数据' : '显示原始诊断数据'}</button>
      {showRaw && <JsonBlock value={props.report.raw} />}
    </section>
  </div>;
}

function DiagnosticCheckCard(props: { check: DiagnosticCheck; openJson: () => void }) {
  const { check } = props;
  return <article class={`diagnostic-check status-${check.status}`}>
    <div class="check-head">
      <span>{diagnosticLabels[check.status]}</span>
      <strong>{check.title}</strong>
    </div>
    <p>{check.summary}</p>
    {check.details.length > 0 && <ul>{check.details.map(detail => <li>{detail}</li>)}</ul>}
    {check.suggestion && <div class="check-suggestion">建议：{check.suggestion}</div>}
    {check.action?.type === 'open-json' && <button class="ghost" onClick={() => props.openJson()}>{check.action.label}</button>}
  </article>;
}

function JsonBlock(props: { value: unknown }) {
  return <pre class="json-block">{JSON.stringify(props.value, null, 2)}</pre>;
}

function GlobalSearch(props: { query: string; results: SearchResult[]; setQuery: (query: string) => void; openResult: (result: SearchResult) => void }) {
  const open = props.query.trim().length >= 2;
  const openResult = (event: Event, result: SearchResult) => {
    event.preventDefault();
    props.openResult(result);
  };
  return <div class="global-search">
    <span class="search-icon">⌕</span>
    <input
      value={props.query}
      placeholder="搜索使用手册和更新日志"
      onInput={event => props.setQuery((event.currentTarget as HTMLInputElement).value)}
      onKeyDown={event => {
        if (event.key === 'Escape') props.setQuery('');
        if (event.key === 'Enter' && props.results[0]) props.openResult(props.results[0]);
      }}
    />
    {open && <div class="search-popover">
      {props.results.length === 0 && <div class="search-empty">没有匹配结果</div>}
      {props.results.map(result => <button
        type="button"
        class="search-result"
        onPointerDown={event => openResult(event, result)}
      >
        <span>{result.kind}</span>
        <strong>{result.title}</strong>
        <small>{result.detail}</small>
      </button>)}
    </div>}
  </div>;
}

type MarkdownHeading = { level: number; text: string; id: string };

function slugify(text: string, index: number): string {
  return `${text.toLowerCase().replace(/[^a-z0-9一-龥]+/g, '-').replace(/^-|-$/g, '') || 'section'}-${index}`;
}

function extractMarkdownHeadings(content: string): MarkdownHeading[] {
  return content.replace(/\r\n/g, '\n').split('\n').flatMap((line, index) => {
    const match = /^(#{1,4})\s+(.+)$/.exec(line);
    if (!match) return [];
    const text = match[2].replace(/[`*_~\[\]]/g, '').trim();
    return [{ level: match[1].length, text, id: slugify(text, index) }];
  });
}

function createMarkdownRenderer(headings: MarkdownHeading[]): MarkdownIt {
  const markdown = new MarkdownIt({ html: true, linkify: true, typographer: true, breaks: false });
  let headingIndex = 0;
  const defaultHeadingOpen = markdown.renderer.rules.heading_open ?? ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
  const defaultLinkOpen = markdown.renderer.rules.link_open ?? ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
  markdown.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const heading = headings[headingIndex];
    headingIndex += 1;
    if (heading) tokens[idx].attrSet('id', heading.id);
    return defaultHeadingOpen(tokens, idx, options, env, self);
  };
  markdown.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('target', '_blank');
    tokens[idx].attrSet('rel', 'noreferrer');
    return defaultLinkOpen(tokens, idx, options, env, self);
  };
  return markdown;
}

function DocumentPage(props: { title: string; content: string }) {
  const [copied, setCopied] = useState(false);
  const allHeadings = useMemo(() => extractMarkdownHeadings(props.content || ''), [props.content]);
  const headings = useMemo(() => allHeadings.filter(heading => heading.level <= 3).slice(0, 24), [allHeadings]);
  const markdown = useMemo(() => createMarkdownRenderer(allHeadings), [allHeadings]);
  const html = useMemo(() => markdown.render(props.content || ''), [markdown, props.content]);
  const cards = headings
    .filter(heading => heading.level === 2)
    .slice(0, props.title === '更新日志' ? 8 : 6)
    .map(heading => {
      const match = /^\[?([^\]\s]+)\]?\s*-\s*(.+)$/.exec(heading.text);
      return { ...heading, label: match?.[1] ?? heading.text, description: match?.[2] ?? '阅读这一节' };
    });
  async function copyPage() {
    await navigator.clipboard?.writeText(props.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }
  return <div class="doc-shell">
    <aside class="doc-sidebar">
      <div class="doc-kicker">文档导航</div>
      <h2>{props.title}</h2>
      <div class="doc-actions">
        <button class="ghost" onClick={() => void copyPage()}>{copied ? '已复制' : '复制页面'}</button>
      </div>
      <nav class="doc-toc">
        {headings.map(heading => <a href={`#${heading.id}`} class={`toc-level-${heading.level}`}>{heading.text}</a>)}
      </nav>
    </aside>
    <article class="doc-content">
      {!props.content && <div class="doc-loading">正在加载文档...</div>}
      {props.content && <div class="doc-hero">
        <span>{props.title === '更新日志' ? '版本记录' : '使用指南'}</span>
        <strong>{props.title}</strong>
      </div>}
      {cards.length > 0 && <div class="update-grid">
        {cards.map(card => <a class="update-card" href={`#${card.id}`}>
          <span>{props.title === '更新日志' ? card.label : '章节'}</span>
          <strong>{card.text}</strong>
          <small>{card.description}</small>
        </a>)}
      </div>}
      <div class="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  </div>;
}

type BackupEntry = {
  name: string;
  path: string;
  kind: string;
  createdAt: string;
  size: number;
};

function formatBytes(size: number): string {
  if (!Number.isFinite(size) || size <= 0) return '0 B';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function BackupsPage(props: { api: <T>(path: string, init?: RequestInit) => Promise<T>; endpoint: string }) {
  const [items, setItems] = useState<BackupEntry[]>([]);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState('');

  async function load() {
    setError('');
    try {
      setItems(await props.api<BackupEntry[]>(props.endpoint));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function restore(item: BackupEntry) {
    if (!window.confirm(`确认恢复备份：${item.name}？\n恢复前会自动再创建一份当前配置备份。`)) return;
    setRestoring(item.path);
    try {
      await props.api('/api/backups/restore', { method: 'POST', body: JSON.stringify({ path: item.path }) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRestoring('');
    }
  }

  useEffect(() => { void load(); }, [props.endpoint]);
  if (error) return <div class="status error">{error}</div>;
  return <section class="panel full-panel backups-page">
    {items.length === 0 && <div class="empty-inspector">还没有备份。保存配置或手动创建备份后会出现在这里。</div>}
    {items.length > 0 && <div class="backup-list">{items.map(item => <article class="backup-card">
      <div>
        <span class="backup-kind">{item.kind}</span>
        <strong>{item.name}</strong>
        <small>{formatDateTime(item.createdAt)} · {formatBytes(item.size)}</small>
      </div>
      <button class="ghost" disabled={Boolean(restoring)} onClick={() => void restore(item)}>{restoring === item.path ? '恢复中...' : '恢复'}</button>
    </article>)}</div>}
  </section>;
}

function Maintenance(props: { checks: unknown[] }) {
  return <section class="panel full-panel maintenance-page">
    <div class="maintenance-list">{props.checks.map(check => {
      const item = check as { id: string; label: string; ok: boolean; details: string[] };
      return <article class={`maintenance-card ${item.ok ? 'ok' : 'warning'}`}>
        <div>
          <strong>{item.label}</strong>
          <span>{item.ok ? '已通过' : '需要处理'}</span>
        </div>
        {item.details.length > 0
          ? <ul>{item.details.map(detail => <li>{detail}</li>)}</ul>
          : <p>未发现遗漏项。</p>}
      </article>;
    })}</div>
  </section>;
}
