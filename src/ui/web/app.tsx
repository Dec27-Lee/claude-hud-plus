import MarkdownIt from 'markdown-it';
import { createPortal } from 'preact/compat';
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
type UiTheme = 'dark' | 'light';
type BuilderWorkspace = 'components' | 'colors';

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
  model: ['display.modelFormat', 'display.showProvider', 'display.providerName', 'display.modelOverride'],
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
  compactions: ['display.showCompactions'],
  customLine: ['display.customLine'],
};

const itemColorPaths: Record<string, string[]> = {
  model: ['colors.model'],
  contextBar: ['colors.context', 'colors.barFilled', 'colors.barEmpty', 'colors.contextBands'],
  contextValue: ['colors.context', 'colors.contextBands'],
  project: ['colors.project'],
  git: ['colors.git', 'colors.gitBranch'],
  usage: ['colors.usage', 'colors.usageWarning', 'colors.barFilled', 'colors.barEmpty', 'colors.usageBands'],
  promptCache: ['colors.context', 'colors.warning'],
  memory: ['colors.usage', 'colors.usageWarning', 'colors.barFilled', 'colors.barEmpty', 'colors.usageBands'],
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
  compactions: ['display.showCompactions'],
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
    title: '用量 / 内存归属色',
    description: '只配置 usage 和 memory 的组件归属色；标题、数值、警告和危险色请到“颜色”页统一配置。',
    paths: ['colors.usage'],
    visibleWhenAny: ['activityLine.warnings.usage', 'activityLine.warnings.memory'],
  },
  {
    title: 'Prompt Cache 归属色',
    description: '只配置 Prompt Cache 正常倒计时使用的上下文色；标题和警告色请到“颜色”页统一配置。',
    paths: ['colors.context'],
    visibleWhenAny: ['activityLine.warnings.promptCache'],
  },
];

function tokenFromUrl(): string {
  return new URLSearchParams(window.location.search).get('token') || '';
}

function readInitialTheme(): UiTheme {
  return window.localStorage.getItem('claude-hud-plus-ui-theme') === 'light' ? 'light' : 'dark';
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
    { title: '组件归属色', description: '这里只配置当前组件或同类组件的主色；标题、数值、状态和进度条颜色请切到右侧“颜色”工作台统一配置。', fields: visualFields },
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
  const [uiTheme, setUiTheme] = useState<UiTheme>(readInitialTheme);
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
      body: JSON.stringify({ config: nextDraft, terminalWidth: measurePreviewColumns(nextDraft), previewTheme: uiTheme }),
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
      await reload();
      setMessage(`已保存配置。\n${saved.diff.semantic.join('\n') || '没有语义变化。'}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    }
  }

  async function restoreSavedConfig() {
    try {
      setError('');
      await reload();
      setMessage('已恢复为当前保存配置。');
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : String(restoreError));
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
    if ((field.ui === 'json' || field.ui === 'row-builder') && typeof value === 'string') {
      try {
        nextValue = JSON.parse(value);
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
    if (!message || message === '已加载当前配置。') return;
    const timer = window.setTimeout(() => setMessage(''), 3600);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    document.documentElement.dataset.uiTheme = uiTheme;
    window.localStorage.setItem('claude-hud-plus-ui-theme', uiTheme);
    if (!previewHtml) return;
    refreshPreview().catch(err => setError(err instanceof Error ? err.message : String(err)));
  }, [uiTheme]);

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
    <div class={`app-shell theme-${uiTheme}`} data-theme={uiTheme}>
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
            <a class="github-link" href="https://github.com/Dec27-Lee/claude-hud-plus" target="_blank" rel="noreferrer" aria-label="打开 GitHub 仓库" title="GitHub 仓库">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.59 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.86.09-.67.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 5.98c.85 0 1.7.12 2.5.35 1.9-1.33 2.74-1.05 2.74-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.19 10.19 0 0 0 22 12.25C22 6.59 17.52 2 12 2Z" />
              </svg>
            </a>
            <button class="theme-toggle" type="button" aria-pressed={uiTheme === 'light'} title={uiTheme === 'dark' ? '当前为深色模式，点击切换到明亮模式' : '当前为明亮模式，点击切换到深色模式'} onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}>
              {uiTheme === 'dark'
                ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 14.33a.75.75 0 0 0-.86-.17 7.05 7.05 0 0 1-9.4-9.4.75.75 0 0 0-.93-1.03 8.56 8.56 0 1 0 11.36 11.36.75.75 0 0 0-.17-.76Z" /></svg>
                : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.25a.75.75 0 0 0 .75-.75V2a.75.75 0 0 0-1.5 0v1.5c0 .41.34.75.75.75Zm0 15.5a.75.75 0 0 0-.75.75V22a.75.75 0 0 0 1.5 0v-1.5a.75.75 0 0 0-.75-.75ZM4.25 12a.75.75 0 0 0-.75-.75H2a.75.75 0 0 0 0 1.5h1.5c.41 0 .75-.34.75-.75Zm17.75-.75h-1.5a.75.75 0 0 0 0 1.5H22a.75.75 0 0 0 0-1.5ZM6.52 5.46 5.46 4.4A.75.75 0 1 0 4.4 5.46l1.06 1.06a.75.75 0 0 0 1.06-1.06Zm12.02 12.02a.75.75 0 0 0-1.06 1.06l1.06 1.06a.75.75 0 1 0 1.06-1.06l-1.06-1.06Zm1.06-12.02a.75.75 0 1 0-1.06-1.06l-1.06 1.06a.75.75 0 1 0 1.06 1.06l1.06-1.06ZM5.46 17.48 4.4 18.54a.75.75 0 1 0 1.06 1.06l1.06-1.06a.75.75 0 1 0-1.06-1.06ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" /></svg>}
              {uiTheme === 'dark' ? '深色模式' : '明亮模式'}
            </button>
            <button class="ghost" onClick={() => { setJsonText(JSON.stringify(draft, null, 2)); setJsonModalOpen(true); }}>查看 JSON</button>
          </div>
        </div>
        {error && <div class="status error">{error}</div>}
        {!error && message && message !== '已加载当前配置。' && <div class="toast success">{message}</div>}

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
          restoreSavedConfig={restoreSavedConfig}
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
  restoreSavedConfig: () => void;
  save: () => void;
}) {
  const rows = currentRows(props.draft);
  const usedItems = new Set(rows.flat());
  const [workspace, setWorkspace] = useState<BuilderWorkspace>('components');
  const [colorQuery, setColorQuery] = useState('');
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
        <div class="preview-actions">
          <button class="ghost" onClick={() => { setWorkspace('colors'); }}>调整颜色</button>
          <button class="ghost" onClick={() => props.refreshPreview()}>刷新预览</button>
        </div>
      </div>
      {props.previewHtml
        ? <div class="colored-preview" dangerouslySetInnerHTML={{ __html: props.previewHtml }} />
        : <div class="colored-preview"><pre class="ansi-preview">暂无预览</pre></div>}
    </section>

    <div class="builder-workspace-bar">
      <div class="builder-workspace-tabs" role="tablist" aria-label="布局编辑器工作区">
        <button type="button" class={workspace === 'components' ? 'active' : ''} onClick={() => setWorkspace('components')}>组件配置</button>
        <button type="button" class={workspace === 'colors' ? 'active' : ''} onClick={() => setWorkspace('colors')}>颜色配置</button>
      </div>
      <div class="builder-workspace-actions">
        <button class="ghost builder-restore-button" onClick={() => props.restoreSavedConfig()}>恢复配置</button>
        <button class="primary builder-save-button" onClick={() => props.save()}>保存配置</button>
      </div>
    </div>

    {workspace === 'components'
      ? <div class="builder-grid">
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
          <PanelHeader title="行布局" />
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
                      onClick={() => { props.setSelection({ rowIndex, itemIndex, item }); setWorkspace('components'); }}
                    >
                      <div class="row-chip-copy">
                        <span>{meta?.label ?? item}</span>
                        <small>{item}</small>
                      </div>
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
            <ComponentInspector
              selection={props.selection}
              selectedMeta={selectedMeta}
              selectedSections={selectedSections}
              draft={props.draft}
              effectiveConfig={props.effectiveConfig}
              updateField={props.updateField}
              openColors={() => { setWorkspace('colors'); }}
            />
          </div>
        </section>
      </div>
      : <section class="panel color-workspace-panel">
        <ColorWorkbench
          fields={props.fields}
          draft={props.draft}
          effectiveConfig={props.effectiveConfig}
          updateField={props.updateField}
          selectedItem={props.selection?.item}
          rowItems={props.rowItems}
          query={colorQuery}
          setQuery={setColorQuery}
        />
      </section>}
  </div>;
}

function ComponentInspector(props: {
  selection: SelectionState;
  selectedMeta: RowItemMeta | null;
  selectedSections: Array<{ title: string; description: string; fields: FieldSchema[] }>;
  draft: JsonObject;
  effectiveConfig: JsonObject;
  updateField: (field: FieldSchema, value: unknown) => void;
  openColors: () => void;
}) {
  if (!props.selection) {
    return <div class="empty-inspector">未选中组件。点击行布局中的组件查看详情，或点击“调整颜色”进入颜色配置。</div>;
  }
  if (!props.selectedMeta) {
    return <div class="empty-inspector">找不到这个组件的元信息。</div>;
  }
  return <div>
    <div class="selected-title">
      <strong>{props.selectedMeta.label}</strong>
      <span>{groupLabels[props.selectedMeta.group] ?? props.selectedMeta.group}</span>
    </div>
    {props.selectedSections.length === 0
      ? <div class="empty-inspector">这个组件没有可视化参数，可通过原始 JSON 调整。</div>
      : <div class="inspector-sections">{props.selectedSections.map(section => <div class="inspector-section">
        <div class="inspector-section-head">
          <strong>{section.title}</strong>
          {section.description && <p>{section.description}</p>}
        </div>
        <div class="inspector-fields">{section.fields.map(field => <FieldControl field={field} value={getFieldValue(props.draft, props.effectiveConfig, field.configPath)} updateField={props.updateField} />)}</div>
      </div>)}</div>}
    <button class="color-context-button" onClick={props.openColors}>调整全局标题 / 数值 / 状态颜色</button>
  </div>;
}

type ColorWorkbenchGroup = {
  id: string;
  label: string;
  description: string;
  paths: string[];
  itemKeys?: string[];
};

const semanticColorGroup: ColorWorkbenchGroup = {
  id: 'semantic',
  label: '全局语义色',
  description: '跨组件共享的标题、数值和状态颜色。',
  paths: ['colors.labelTitle', 'colors.labelValue', 'colors.warning', 'colors.critical'],
};

const componentColorGroups: ColorWorkbenchGroup[] = [
  {
    id: 'model',
    label: 'Model 组件',
    description: '模型组件自己的显示色。',
    paths: ['colors.model'],
    itemKeys: ['model'],
  },
  {
    id: 'project',
    label: 'Project 组件',
    description: '项目路径组件自己的显示色。',
    paths: ['colors.project'],
    itemKeys: ['project'],
  },
  {
    id: 'git',
    label: 'Git 组件',
    description: 'Git 普通信息和分支信息的显示色。',
    paths: ['colors.git', 'colors.gitBranch'],
    itemKeys: ['git'],
  },
  {
    id: 'context',
    label: 'Context 组件',
    description: '上下文进度相关颜色、进度条字符和上下文分段色带。',
    paths: ['colors.context', 'colors.barFilled', 'colors.barEmpty', 'colors.contextBands'],
    itemKeys: ['contextBar', 'contextValue'],
  },
  {
    id: 'usage',
    label: 'Usage / Memory 组件',
    description: '用量与内存进度相关颜色、进度条字符和用量分段色带。',
    paths: ['colors.usage', 'colors.usageWarning', 'colors.barFilled', 'colors.barEmpty', 'colors.usageBands'],
    itemKeys: ['usage', 'memory'],
  },
  {
    id: 'prompt-cache',
    label: 'Prompt Cache 组件',
    description: 'Prompt Cache 正常和警告状态显示色。',
    paths: ['colors.context', 'colors.warning'],
    itemKeys: ['promptCache'],
  },
  {
    id: 'custom',
    label: 'Custom 组件',
    description: '自定义文本组件的显示色。',
    paths: ['colors.custom'],
    itemKeys: ['customLine'],
  },
];

const colorWorkbenchGroups: ColorWorkbenchGroup[] = [semanticColorGroup, ...componentColorGroups];

function matchesColorQuery(field: FieldSchema, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return [field.label, field.description ?? '', field.configPath, field.group]
    .some(value => value.toLowerCase().includes(normalized));
}

type ColorBandEditorRow = {
  min: string;
  color: string;
};

function colorBandSummary(value: unknown): string {
  if (Array.isArray(value)) return `${value.length} 条规则`;
  return '0 条规则';
}

function bandRowsFromValue(value: unknown): ColorBandEditorRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => item && typeof item === 'object')
    .map(item => {
      const record = item as Record<string, unknown>;
      return {
        min: typeof record.min === 'number' ? String(record.min) : '',
        color: typeof record.color === 'number' ? String(record.color) : typeof record.color === 'string' ? record.color : '',
      };
    });
}

function bandRowsToValue(rows: ColorBandEditorRow[]): Array<{ min: number; color: string | number }> {
  return rows.flatMap(row => {
    const min = Number(row.min);
    const colorText = row.color.trim();
    if (!Number.isFinite(min) || min < 0 || min > 100 || !colorText) return [];
    const color = /^\d+$/.test(colorText) ? Number(colorText) : colorText;
    return [{ min, color }];
  });
}

function ColorBandEditor(props: {
  field: FieldSchema;
  value: unknown;
  close: () => void;
  updateField: (field: FieldSchema, value: unknown) => void;
}) {
  const [rows, setRows] = useState<ColorBandEditorRow[]>(() => bandRowsFromValue(props.value));
  function updateRow(index: number, nextRow: ColorBandEditorRow) {
    setRows(rows.map((row, rowIndex) => rowIndex === index ? nextRow : row));
  }
  function addRow() {
    setRows([...rows, { min: '', color: '#38bdf8' }]);
  }
  function saveRows() {
    props.updateField(props.field, bandRowsToValue(rows));
    props.close();
  }

  const modal = <div class="modal-backdrop" onClick={props.close}>
    <section class="modal color-band-modal" onClick={event => event.stopPropagation()}>
      <div class="modal-head">
        <div>
          <h3>{props.field.label}</h3>
          <p>按百分比阈值配置颜色分段。数值越高的分段会优先生效。</p>
        </div>
        <button class="text-button" onClick={props.close}>关闭</button>
      </div>
      <div class="color-band-table">
        <div class="color-band-table-head">
          <span>起始百分比</span>
          <span>颜色</span>
          <span>操作</span>
        </div>
        {rows.length === 0 && <div class="empty-inspector">暂无分段规则，点击下方按钮添加。</div>}
        {rows.map((row, index) => {
          const isHex = /^#[0-9a-fA-F]{6}$/.test(row.color);
          return <div class="color-band-row">
            <input class="input" type="number" min="0" max="100" value={row.min} placeholder="0-100" onInput={event => updateRow(index, { ...row, min: (event.currentTarget as HTMLInputElement).value })} />
            <div class="color-row-control color-row-control-color">
              <input type="color" value={isHex ? row.color : '#38bdf8'} onInput={event => updateRow(index, { ...row, color: (event.currentTarget as HTMLInputElement).value })} />
              <input class="input" value={row.color} placeholder="cyan / #38bdf8 / 208" onInput={event => updateRow(index, { ...row, color: (event.currentTarget as HTMLInputElement).value })} />
            </div>
            <button class="text-button danger-text" onClick={() => setRows(rows.filter((_, rowIndex) => rowIndex !== index))}>删除</button>
          </div>;
        })}
      </div>
      <div class="modal-actions">
        <button class="ghost" onClick={addRow}>+ 添加分段</button>
        <button class="ghost" onClick={props.close}>取消</button>
        <button class="primary" onClick={saveRows}>保存分段</button>
      </div>
    </section>
  </div>;

  return createPortal(modal, document.body);
}

function ColorConfigField(props: {
  field: FieldSchema;
  draft: JsonObject;
  effectiveConfig: JsonObject;
  updateField: (field: FieldSchema, value: unknown) => void;
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const value = getFieldValue(props.draft, props.effectiveConfig, props.field.configPath);
  const textValue = String(value ?? '');
  const isHex = /^#[0-9a-fA-F]{6}$/.test(textValue);

  if (props.field.ui === 'json') {
    return <div class="color-field-row color-field-row-json" title={props.field.description}>
      <div class="color-field-inline">
        <div class="color-field-copy">
          <strong>{props.field.label}</strong>
          <span>{colorBandSummary(value)}</span>
        </div>
        <button type="button" class="color-band-toggle" onClick={() => setEditorOpen(true)}>编辑分段</button>
      </div>
      {editorOpen && <ColorBandEditor field={props.field} value={value} updateField={props.updateField} close={() => setEditorOpen(false)} />}
    </div>;
  }

  const control = props.field.ui === 'color'
    ? <div class="color-row-control color-row-control-color">
      <input type="color" value={isHex ? textValue : '#38bdf8'} onInput={event => props.updateField(props.field, (event.currentTarget as HTMLInputElement).value)} />
      <input class="input" value={textValue} placeholder="dim / cyan / #38bdf8 / 208" onInput={event => props.updateField(props.field, (event.currentTarget as HTMLInputElement).value)} />
    </div>
    : <input class="input" value={textValue} onInput={event => props.updateField(props.field, (event.currentTarget as HTMLInputElement).value)} />;

  return <div class="color-field-row" title={props.field.description}>
    <div class="color-field-copy">
      <strong>{props.field.label}</strong>
    </div>
    {control}
  </div>;
}

function ColorFieldList(props: {
  fields: FieldSchema[];
  draft: JsonObject;
  effectiveConfig: JsonObject;
  updateField: (field: FieldSchema, value: unknown) => void;
}) {
  if (props.fields.length === 0) {
    return <div class="empty-inspector">没有匹配的颜色项。</div>;
  }
  return <div class="color-field-list">
    {props.fields.map(field => <ColorConfigField field={field} draft={props.draft} effectiveConfig={props.effectiveConfig} updateField={props.updateField} />)}
  </div>;
}

function fieldMapByPath(fields: FieldSchema[]): Map<string, FieldSchema> {
  return new Map(fields.filter(field => field.configPath.startsWith('colors.')).map(field => [field.configPath, field]));
}

function colorGroupFields(group: ColorWorkbenchGroup, fieldsByPath: Map<string, FieldSchema>, query: string): FieldSchema[] {
  const fields = group.paths.map(path => fieldsByPath.get(path)).filter((field): field is FieldSchema => Boolean(field));
  const normalized = query.trim().toLowerCase();
  if (!normalized) return fields;
  const groupMatched = [group.label, group.description, group.id].some(value => value.toLowerCase().includes(normalized));
  return groupMatched ? fields : fields.filter(field => matchesColorQuery(field, query));
}

function groupForSelectedItem(selectedItem: string | undefined): ColorWorkbenchGroup | null {
  if (!selectedItem) return null;
  return componentColorGroups.find(group => group.itemKeys?.includes(selectedItem)) ?? null;
}

function ColorWorkbench(props: {
  fields: FieldSchema[];
  draft: JsonObject;
  effectiveConfig: JsonObject;
  updateField: (field: FieldSchema, value: unknown) => void;
  selectedItem?: string;
  rowItems: Record<string, RowItemMeta>;
  query: string;
  setQuery: (query: string) => void;
}) {
  const [selectedOnly, setSelectedOnly] = useState(false);
  const fieldsByPath = fieldMapByPath(props.fields);
  const selectedGroup = groupForSelectedItem(props.selectedItem);
  const selectedMeta = props.selectedItem ? props.rowItems[props.selectedItem] : null;
  const query = props.query.trim();
  const visibleGroups = selectedOnly && selectedGroup ? [selectedGroup] : colorWorkbenchGroups;
  const groupsWithFields = visibleGroups
    .map(group => ({ group, fields: colorGroupFields(group, fieldsByPath, query) }))
    .filter(item => item.fields.length > 0);

  return <div class="color-workbench">
    <div class="color-workbench-tools">
      <input class="input color-search" value={props.query} placeholder="搜索颜色项或组件，例如 Git / Context / 警告 / 分段" onInput={event => props.setQuery((event.currentTarget as HTMLInputElement).value)} />
      <button type="button" class={selectedOnly ? 'color-filter active' : 'color-filter'} disabled={!selectedGroup} onClick={() => setSelectedOnly(!selectedOnly)}>
        {selectedMeta ? `只看 ${selectedMeta.label}` : '先选组件'}
      </button>
    </div>
    <div class="color-sections">
      {groupsWithFields.map(({ group, fields }) => <section class={`${group.id === selectedGroup?.id ? 'color-section color-focus-section' : 'color-section'} color-section-${group.id}`} id={`color-section-${group.id}`}>
        <div class="color-section-head">
          <strong>{group.label}</strong>
          {group.id !== 'semantic' && <span>{fields.length} 项</span>}
        </div>
        <ColorFieldList fields={fields} draft={props.draft} effectiveConfig={props.effectiveConfig} updateField={props.updateField} />
      </section>)}
      {groupsWithFields.length === 0 && <div class="empty-inspector">没有匹配的颜色配置。</div>}
    </div>
  </div>;
}

function PanelHeader(props: { title: string; description?: string }) {
  return <div class="panel-header"><h3>{props.title}</h3>{props.description && <p>{props.description}</p>}</div>;
}

function FieldControl(props: { field: FieldSchema; value: unknown; updateField: (field: FieldSchema, value: unknown) => void; compact?: boolean }) {
  const { field, value } = props;
  const [bandEditorOpen, setBandEditorOpen] = useState(false);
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
      <input type="color" value={isHex ? textValue : '#38bdf8'} onInput={event => props.updateField(field, (event.currentTarget as HTMLInputElement).value)} />
      <input class="input" value={textValue} placeholder="dim / cyan / #38bdf8 / 208" onInput={event => props.updateField(field, (event.currentTarget as HTMLInputElement).value)} />
    </div>;
  } else if (field.ui === 'json' && field.configPath.startsWith('colors.') && field.configPath.endsWith('Bands')) {
    control = <div class="component-band-entry">
      <span>{colorBandSummary(value)}</span>
      <button type="button" class="color-band-toggle" onClick={() => setBandEditorOpen(true)}>编辑分段</button>
      {bandEditorOpen && <ColorBandEditor field={field} value={value} updateField={props.updateField} close={() => setBandEditorOpen(false)} />}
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
  const allHeadings = useMemo(() => extractMarkdownHeadings(props.content || ''), [props.content]);
  const headings = useMemo(() => allHeadings.filter(heading => heading.level <= 3).slice(0, 24), [allHeadings]);
  const markdown = useMemo(() => createMarkdownRenderer(allHeadings), [allHeadings]);
  const html = useMemo(() => markdown.render(props.content || ''), [markdown, props.content]);
  return <div class="doc-shell">
    <aside class="doc-sidebar">
      <div class="doc-kicker">文档导航</div>
      <h2>{props.title}</h2>
      <nav class="doc-toc">
        {headings.map(heading => <a href={`#${heading.id}`} class={`toc-level-${heading.level}`}>{heading.text}</a>)}
      </nav>
    </aside>
    <article class="doc-content">
      {!props.content && <div class="doc-loading">正在加载文档...</div>}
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
