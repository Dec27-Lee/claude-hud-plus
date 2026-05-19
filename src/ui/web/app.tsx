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

type InspectorConditionalPaths = {
  enabledPath: string;
  paths: string[];
};

type InspectorSection = {
  title: string;
  description: string;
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

export function App() {
  const token = useMemo(tokenFromUrl, []);
  const [active, setActive] = useState('builder');
  const [fields, setFields] = useState<FieldSchema[]>([]);
  const [rowItems, setRowItems] = useState<Record<string, RowItemMeta>>({});
  const [overview, setOverview] = useState<JsonObject | null>(null);
  const [draft, setDraft] = useState<JsonObject>({});
  const [effectiveConfig, setEffectiveConfig] = useState<JsonObject>({});
  const [jsonText, setJsonText] = useState('{}');
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [message, setMessage] = useState('正在加载...');
  const [error, setError] = useState('');
  const [selection, setSelection] = useState<SelectionState>(null);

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
    const [overviewData, fieldsData, rowData, rawData, effectiveData] = await Promise.all([
      api<JsonObject>('/api/overview'),
      api<FieldSchema[]>('/api/registry/fields'),
      api<Record<string, RowItemMeta>>('/api/registry/row-items'),
      api<{ rawObject: JsonObject | null; parseError: string | null }>('/api/config/raw'),
      api<{ config: JsonObject }>('/api/config/effective'),
    ]);
    const loadedDraft = rawData.rawObject && Object.keys(rawData.rawObject).length > 0 ? rawData.rawObject : effectiveData.config;
    const nextDraft = normalizeRowPresence(loadedDraft);
    setOverview(overviewData);
    setFields(fieldsData);
    setRowItems(rowData);
    setEffectiveConfig(effectiveData.config);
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
              <p>Local Config Console</p>
            </div>
          </div>
          <div class="nav topnav">
            {pages.map(page => <button class={active === page.id ? 'active' : ''} onClick={() => setActive(page.id)}>{page.title}</button>)}
          </div>
          <div class="actions">
            {active === 'builder' && <button class="ghost" onClick={() => { setJsonText(JSON.stringify(draft, null, 2)); setJsonModalOpen(true); }}>查看 JSON</button>}
            <button class="ghost" onClick={() => reload()}>重新加载</button>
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
        {active === 'diagnostics' && <DiagnosticsPage overview={overview} />}
        {active === 'manual' && <DocumentPage api={api} endpoint="/api/docs/readme" />}
        {active === 'changelog' && <DocumentPage api={api} endpoint="/api/docs/changelog" />}
        {active === 'backups' && <RemoteList api={api} endpoint="/api/backups" />}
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
          <span class="eyebrow">Live Preview</span>
          <h3>真实 HUD 输出预览</h3>
        </div>
        <button class="ghost" onClick={() => props.refreshPreview()}>刷新预览</button>
      </div>
      {props.previewHtml
        ? <div class="colored-preview" dangerouslySetInnerHTML={{ __html: props.previewHtml }} />
        : <div class="colored-preview"><pre class="ansi-preview">暂无预览</pre></div>}
    </section>

    <div class="builder-grid">
      <section class="panel palette-panel">
        <PanelHeader title="组件库" description="把组件拖到中间行布局里。" />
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
            <p>每一行就是 statusLine 的一行，拖拽排序后会写入 rows。</p>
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
                    <small>{item}</small>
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
        <PanelHeader title="组件详情" description="点击中间的组件后，在这里调整它的显示参数。" />
        <div class="panel-scroll">
          {!props.selection && <div class="empty-inspector">未选中组件。点击行布局中的组件查看详情。</div>}
          {props.selection && selectedMeta && <div>
            <div class="selected-title">
              <strong>{selectedMeta.label}</strong>
              <span>{props.selection.item}</span>
            </div>
            <div class="meta-card">
              <div><span>所属分组</span><strong>{groupLabels[selectedMeta.group] ?? selectedMeta.group}</strong></div>
              <div><span>布局来源</span><strong>rows[{props.selection.rowIndex}][{props.selection.itemIndex}]</strong></div>
              <div><span>预览类型</span><strong>{selectedMeta.previewKind}</strong></div>
            </div>
            {selectedSections.length === 0
              ? <div class="empty-inspector">这个组件没有可视化参数，可通过原始 JSON 调整。</div>
              : <div class="inspector-sections">{selectedSections.map(section => <div class="inspector-section">
                <div class="inspector-section-head">
                  <strong>{section.title}</strong>
                  <p>{section.description}</p>
                </div>
                <div class="inspector-fields">{section.fields.map(field => <FieldControl field={field} value={getFieldValue(props.draft, props.effectiveConfig, field.configPath)} updateField={props.updateField} />)}</div>
              </div>)}</div>}
          </div>}
        </div>
      </section>
    </div>
  </div>;
}

function PanelHeader(props: { title: string; description: string }) {
  return <div class="panel-header"><h3>{props.title}</h3><p>{props.description}</p></div>;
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
  return <div class={props.compact ? 'field compact' : 'field'}><label>{field.label}{field.advanced && <span class="badge">高级</span>}<small>{field.configPath}</small></label>{field.description && <p class="field-description">{field.description}</p>}{control}</div>;
}

function DiagnosticsPage(props: { overview: JsonObject | null }) {
  return <div class="two-column">
    <section class="panel"><PanelHeader title="statusLine" description="检测 settings.json 中的 statusLine 配置。" /><JsonBlock value={props.overview?.statusLine ?? {}} /></section>
    <section class="panel"><PanelHeader title="CCR" description="只读诊断 CCR，不切换、不 kill。" /><JsonBlock value={props.overview?.ccr ?? {}} /></section>
    <section class="panel"><PanelHeader title="配置状态" description="当前 raw config 和路径。" /><JsonBlock value={props.overview?.config ?? {}} /></section>
  </div>;
}

function JsonBlock(props: { value: unknown }) {
  return <pre class="json-block">{JSON.stringify(props.value, null, 2)}</pre>;
}

function DocumentPage(props: { api: <T>(path: string, init?: RequestInit) => Promise<T>; endpoint: string }) {
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    props.api<{ content: string }>(props.endpoint)
      .then(result => setContent(result.content))
      .catch(err => setError(err instanceof Error ? err.message : String(err)));
  }, [props.endpoint]);
  if (error) return <div class="status error">{error}</div>;
  return <section class="panel full-panel document-panel"><pre class="markdown-block">{content || '正在加载文档...'}</pre></section>;
}

function RemoteList(props: { api: <T>(path: string, init?: RequestInit) => Promise<T>; endpoint: string }) {
  const [items, setItems] = useState<unknown[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    props.api<unknown[]>(props.endpoint).then(setItems).catch(err => setError(err instanceof Error ? err.message : String(err)));
  }, [props.endpoint]);
  if (error) return <div class="status error">{error}</div>;
  return <section class="panel full-panel"><div class="list">{items.map(item => <div class="list-item"><JsonBlock value={item} /></div>)}</div></section>;
}

function Maintenance(props: { checks: unknown[] }) {
  return <section class="panel full-panel"><div class="list">{props.checks.map(check => {
    const item = check as { id: string; label: string; ok: boolean; details: string[] };
    return <div class="list-item"><strong>{item.label}</strong><span class="badge">{item.ok ? 'OK' : '需要处理'}</span><JsonBlock value={item.details} /></div>;
  })}</div></section>;
}
