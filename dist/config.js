import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { getHudPluginDir } from './claude-config-dir.js';
export const DEFAULT_ELEMENT_ORDER = [
    'project',
    'addedDirs',
    'context',
    'usage',
    'promptCache',
    'memory',
    'environment',
    'tools',
    'agents',
    'todos',
    'sessionTime',
];
export const DEFAULT_MERGE_GROUPS = [
    ['context', 'usage'],
];
export const DEFAULT_ROWS = [
    ['model', 'contextBar', 'contextValue'],
    ['project', 'addedDirs', 'git'],
    ['sessionTokens'],
    ['activity'],
];
const DEFAULT_ACTIVITY_LINE_ITEMS = ['todos', 'agents', 'tools', 'sessionTime'];
const DEFAULT_ACTIVITY_LINE_WARNINGS = ['usage', 'memory', 'environment', 'promptCache'];
const DEFAULT_ACTIVITY_LINE = {
    mode: 'auto',
    maxWidthRatio: 0.9,
    toolNameFormat: 'short',
    items: {
        todos: true,
        agents: true,
        tools: true,
        sessionTime: false,
    },
    warnings: {
        usage: true,
        memory: true,
        environment: true,
        promptCache: false,
    },
};
const KNOWN_ELEMENTS = new Set(DEFAULT_ELEMENT_ORDER);
const KNOWN_ROW_ITEMS = new Set([
    'model',
    'contextBar',
    'contextValue',
    'project',
    'git',
    'addedDirs',
    'sessionTokens',
    'usage',
    'promptCache',
    'memory',
    'environment',
    'tools',
    'agents',
    'todos',
    'activity',
    'sessionTime',
    'compactions',
    'customLine',
]);
export const DEFAULT_CONFIG = {
    language: 'en',
    rows: DEFAULT_ROWS.map(row => [...row]),
    rowOverflow: 'truncate',
    activityLine: {
        mode: DEFAULT_ACTIVITY_LINE.mode,
        maxWidthRatio: DEFAULT_ACTIVITY_LINE.maxWidthRatio,
        toolNameFormat: DEFAULT_ACTIVITY_LINE.toolNameFormat,
        items: { ...DEFAULT_ACTIVITY_LINE.items },
        warnings: { ...DEFAULT_ACTIVITY_LINE.warnings },
    },
    showSeparators: false,
    pathLevels: 1,
    maxWidth: null,
    elementOrder: [...DEFAULT_ELEMENT_ORDER],
    gitStatus: {
        enabled: true,
        showDirty: true,
        showAheadBehind: false,
        showFileStats: false,
        branchOverflow: 'truncate',
        pushWarningThreshold: 0,
        pushCriticalThreshold: 0,
    },
    display: {
        showModel: true,
        showProject: true,
        showAddedDirs: true,
        addedDirsLayout: 'inline',
        showContextBar: true,
        contextValue: 'both',
        contextWindowSizeOverride: null,
        showConfigCounts: false,
        showCost: false,
        showDuration: false,
        showSpeed: false,
        showTokenBreakdown: true,
        showUsage: false,
        usageValue: 'percent',
        usageBarEnabled: true,
        showResetLabel: true,
        usageCompact: false,
        showTools: true,
        showAgents: true,
        showTodos: true,
        showSessionName: false,
        showClaudeCodeVersion: false,
        showEffortLevel: true,
        showMemoryUsage: false,
        showPromptCache: false,
        promptCacheTtlSeconds: 300,
        showSessionTokens: true,
        showOutputStyle: false,
        showSessionStartDate: false,
        showLastResponseAt: false,
        showCompactions: false,
        mergeGroups: DEFAULT_MERGE_GROUPS.map(group => [...group]),
        autocompactBuffer: 'enabled',
        contextWarningThreshold: 70,
        contextCriticalThreshold: 85,
        usageThreshold: 0,
        sevenDayThreshold: 0,
        environmentThreshold: 0,
        externalUsagePath: '',
        externalUsageWritePath: '',
        externalUsageFreshnessMs: 300000,
        modelFormat: 'full',
        modelOverride: '',
        showProvider: false,
        providerName: '',
        customLine: '',
        timeFormat: 'relative',
    },
    colors: {
        context: '#22D3EE',
        usage: 'brightBlue',
        warning: '#F59E0B',
        usageWarning: 'brightMagenta',
        critical: '#F43F5E',
        model: '#38BDF8',
        project: '#FBBF24',
        git: '#C084FC',
        gitBranch: '#22D3EE',
        label: 'dim',
        labelTitle: '#38BDF8',
        labelValue: '#b8eaff',
        custom: 208,
        barFilled: '█',
        barEmpty: '░',
        contextBands: [],
        usageBands: [],
    },
};
export function getConfigPath() {
    const homeDir = os.homedir();
    return path.join(getHudPluginDir(homeDir), 'config.json');
}
function validatePathLevels(value) {
    return value === 1 || value === 2 || value === 3;
}
function validateAutocompactBuffer(value) {
    return value === 'enabled' || value === 'disabled';
}
function validateGitBranchOverflow(value) {
    return value === 'truncate' || value === 'wrap';
}
function validateContextValue(value) {
    return value === 'percent' || value === 'tokens' || value === 'remaining' || value === 'both';
}
function validateUsageValue(value) {
    return value === 'percent' || value === 'remaining';
}
function validateLanguage(value) {
    return value === 'en' || value === 'zh';
}
function validateModelFormat(value) {
    return value === 'full' || value === 'compact' || value === 'short';
}
function validateTimeFormat(value) {
    return value === 'relative' || value === 'absolute' || value === 'both';
}
function validateActivityMode(value) {
    return value === 'auto' || value === 'details' || value === 'summary';
}
function validateToolNameFormat(value) {
    return value === 'full' || value === 'short';
}
function validateActivityItems(value) {
    return validateToggleObject(value, DEFAULT_ACTIVITY_LINE.items, DEFAULT_ACTIVITY_LINE_ITEMS);
}
function validateActivityWarnings(value) {
    return validateToggleObject(value, DEFAULT_ACTIVITY_LINE.warnings, DEFAULT_ACTIVITY_LINE_WARNINGS);
}
function validateToggleObject(value, fallback, order) {
    const result = { ...fallback };
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return result;
    }
    const raw = value;
    for (const key of order) {
        if (typeof raw[key] === 'boolean') {
            result[key] = raw[key];
        }
    }
    return result;
}
function validateRatio(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1
        ? value
        : fallback;
}
function validateColorName(value) {
    return value === 'dim'
        || value === 'red'
        || value === 'green'
        || value === 'yellow'
        || value === 'magenta'
        || value === 'cyan'
        || value === 'brightBlue'
        || value === 'brightMagenta';
}
const UNSAFE_CODEPOINT = /[\p{Cc}\p{Cf}\p{Variation_Selector}\p{Zl}\p{Zp}\p{Cn}]/u;
function validateBarChar(value) {
    if (typeof value !== 'string' || value.length === 0)
        return false;
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    if (Array.from(segmenter.segment(value)).length !== 1)
        return false;
    for (const ch of value) {
        if (UNSAFE_CODEPOINT.test(ch))
            return false;
    }
    return true;
}
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
function validateColorValue(value) {
    if (validateColorName(value))
        return true;
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 255)
        return true;
    if (typeof value === 'string' && HEX_COLOR_PATTERN.test(value))
        return true;
    return false;
}
function validateColorBands(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    const seen = new Set();
    const bands = [];
    for (const entry of value) {
        if (!entry || typeof entry !== 'object') {
            continue;
        }
        const raw = entry;
        const min = raw.min;
        if (typeof min !== 'number' || !Number.isFinite(min) || min < 0 || min > 100 || seen.has(min)) {
            continue;
        }
        if (!validateColorValue(raw.color)) {
            continue;
        }
        seen.add(min);
        bands.push({ min, color: raw.color });
    }
    return bands.sort((a, b) => b.min - a.min);
}
function validateElementOrder(value) {
    if (!Array.isArray(value) || value.length === 0) {
        return [...DEFAULT_ELEMENT_ORDER];
    }
    const seen = new Set();
    const elementOrder = [];
    for (const item of value) {
        if (typeof item !== 'string' || !KNOWN_ELEMENTS.has(item)) {
            continue;
        }
        const element = item;
        if (seen.has(element)) {
            continue;
        }
        seen.add(element);
        elementOrder.push(element);
    }
    return elementOrder.length > 0 ? elementOrder : [...DEFAULT_ELEMENT_ORDER];
}
function validateRows(value) {
    if (!Array.isArray(value) || value.length === 0) {
        return DEFAULT_ROWS.map(row => [...row]);
    }
    const rows = [];
    for (const row of value) {
        if (!Array.isArray(row)) {
            continue;
        }
        const normalizedRow = [];
        const seen = new Set();
        for (const item of row) {
            if (typeof item !== 'string' || !KNOWN_ROW_ITEMS.has(item)) {
                continue;
            }
            const rowItem = item;
            if (seen.has(rowItem)) {
                continue;
            }
            seen.add(rowItem);
            normalizedRow.push(rowItem);
        }
        if (normalizedRow.length > 0) {
            rows.push(normalizedRow);
        }
    }
    return rows.length > 0 ? rows : DEFAULT_ROWS.map(row => [...row]);
}
function validateRowOverflow(value) {
    return value === 'wrap' || value === 'truncate' ? value : DEFAULT_CONFIG.rowOverflow;
}
function validateMergeGroups(value) {
    if (!Array.isArray(value)) {
        return DEFAULT_MERGE_GROUPS.map(group => [...group]);
    }
    if (value.length === 0) {
        return [];
    }
    const usedElements = new Set();
    const mergeGroups = [];
    for (const group of value) {
        if (!Array.isArray(group)) {
            continue;
        }
        const seenInGroup = new Set();
        const normalizedGroup = [];
        const pendingElements = [];
        for (const item of group) {
            if (typeof item !== 'string' || !KNOWN_ELEMENTS.has(item)) {
                continue;
            }
            const element = item;
            if (seenInGroup.has(element) || usedElements.has(element)) {
                continue;
            }
            seenInGroup.add(element);
            normalizedGroup.push(element);
            pendingElements.push(element);
        }
        if (normalizedGroup.length >= 2) {
            for (const element of pendingElements) {
                usedElements.add(element);
            }
            mergeGroups.push(normalizedGroup);
        }
    }
    return mergeGroups.length > 0
        ? mergeGroups
        : DEFAULT_MERGE_GROUPS.map(group => [...group]);
}
function migrateConfig(userConfig) {
    const migrated = { ...userConfig };
    if ('layout' in userConfig) {
        if (typeof userConfig.layout === 'string') {
            migrated.showSeparators = userConfig.layout === 'separators';
        }
        else if (typeof userConfig.layout === 'object' && userConfig.layout !== null) {
            const obj = userConfig.layout;
            if (typeof obj.showSeparators === 'boolean')
                migrated.showSeparators = obj.showSeparators;
            if (typeof obj.pathLevels === 'number')
                migrated.pathLevels = obj.pathLevels;
        }
        delete migrated.layout;
    }
    return migrated;
}
function validateThreshold(value, max = 100) {
    if (typeof value !== 'number')
        return 0;
    return Math.max(0, Math.min(max, value));
}
function validateContextThreshold(value, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value))
        return fallback;
    return Math.max(0, Math.min(100, value));
}
function validateCountThreshold(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return 0;
    }
    return Math.max(0, Math.floor(value));
}
function validateDurationSeconds(value, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        return fallback;
    }
    return Math.floor(value);
}
function validateOptionalPositiveInteger(value) {
    if (value == null || value === '') {
        return null;
    }
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        return null;
    }
    return Math.floor(value);
}
function validateOptionalPath(value) {
    return typeof value === 'string' ? value.trim() : '';
}
function validateFreshnessMs(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return DEFAULT_CONFIG.display.externalUsageFreshnessMs;
    }
    return Math.max(0, Math.floor(value));
}
export function mergeConfig(userConfig) {
    const migrated = migrateConfig(userConfig);
    const language = validateLanguage(migrated.language)
        ? migrated.language
        : DEFAULT_CONFIG.language;
    const rows = validateRows(migrated.rows);
    const rowOverflow = validateRowOverflow(migrated.rowOverflow);
    const activityLineInput = migrated.activityLine;
    const displayInput = migrated.display;
    const rawActivityMode = activityLineInput?.mode ?? displayInput?.activityMode;
    const rawToolNameFormat = activityLineInput?.toolNameFormat ?? displayInput?.toolNameFormat;
    const activityLine = {
        mode: validateActivityMode(rawActivityMode) ? rawActivityMode : DEFAULT_CONFIG.activityLine.mode,
        maxWidthRatio: validateRatio(activityLineInput?.maxWidthRatio ?? displayInput?.activityMaxWidthRatio, DEFAULT_CONFIG.activityLine.maxWidthRatio),
        toolNameFormat: validateToolNameFormat(rawToolNameFormat)
            ? rawToolNameFormat
            : DEFAULT_CONFIG.activityLine.toolNameFormat,
        items: validateActivityItems(activityLineInput?.items),
        warnings: validateActivityWarnings(activityLineInput?.warnings),
    };
    const showSeparators = typeof migrated.showSeparators === 'boolean'
        ? migrated.showSeparators
        : DEFAULT_CONFIG.showSeparators;
    const pathLevels = validatePathLevels(migrated.pathLevels)
        ? migrated.pathLevels
        : DEFAULT_CONFIG.pathLevels;
    const rawMaxWidth = migrated.maxWidth;
    const maxWidth = (typeof rawMaxWidth === 'number' && Number.isFinite(rawMaxWidth) && rawMaxWidth > 0)
        ? Math.floor(rawMaxWidth)
        : null;
    const elementOrder = validateElementOrder(migrated.elementOrder);
    const gitStatus = {
        enabled: typeof migrated.gitStatus?.enabled === 'boolean'
            ? migrated.gitStatus.enabled
            : DEFAULT_CONFIG.gitStatus.enabled,
        showDirty: typeof migrated.gitStatus?.showDirty === 'boolean'
            ? migrated.gitStatus.showDirty
            : DEFAULT_CONFIG.gitStatus.showDirty,
        showAheadBehind: typeof migrated.gitStatus?.showAheadBehind === 'boolean'
            ? migrated.gitStatus.showAheadBehind
            : DEFAULT_CONFIG.gitStatus.showAheadBehind,
        showFileStats: typeof migrated.gitStatus?.showFileStats === 'boolean'
            ? migrated.gitStatus.showFileStats
            : DEFAULT_CONFIG.gitStatus.showFileStats,
        branchOverflow: validateGitBranchOverflow(migrated.gitStatus?.branchOverflow)
            ? migrated.gitStatus.branchOverflow
            : DEFAULT_CONFIG.gitStatus.branchOverflow,
        pushWarningThreshold: validateCountThreshold(migrated.gitStatus?.pushWarningThreshold),
        pushCriticalThreshold: validateCountThreshold(migrated.gitStatus?.pushCriticalThreshold),
    };
    const display = {
        showModel: typeof migrated.display?.showModel === 'boolean'
            ? migrated.display.showModel
            : DEFAULT_CONFIG.display.showModel,
        showProject: typeof migrated.display?.showProject === 'boolean'
            ? migrated.display.showProject
            : DEFAULT_CONFIG.display.showProject,
        showAddedDirs: typeof migrated.display?.showAddedDirs === 'boolean'
            ? migrated.display.showAddedDirs
            : DEFAULT_CONFIG.display.showAddedDirs,
        addedDirsLayout: (migrated.display?.addedDirsLayout === 'inline' || migrated.display?.addedDirsLayout === 'line')
            ? migrated.display.addedDirsLayout
            : DEFAULT_CONFIG.display.addedDirsLayout,
        showContextBar: typeof migrated.display?.showContextBar === 'boolean'
            ? migrated.display.showContextBar
            : DEFAULT_CONFIG.display.showContextBar,
        contextValue: validateContextValue(migrated.display?.contextValue)
            ? migrated.display.contextValue
            : DEFAULT_CONFIG.display.contextValue,
        contextWindowSizeOverride: validateOptionalPositiveInteger(migrated.display?.contextWindowSizeOverride),
        showConfigCounts: typeof migrated.display?.showConfigCounts === 'boolean'
            ? migrated.display.showConfigCounts
            : DEFAULT_CONFIG.display.showConfigCounts,
        showCost: typeof migrated.display?.showCost === 'boolean'
            ? migrated.display.showCost
            : DEFAULT_CONFIG.display.showCost,
        showDuration: typeof migrated.display?.showDuration === 'boolean'
            ? migrated.display.showDuration
            : DEFAULT_CONFIG.display.showDuration,
        showSpeed: typeof migrated.display?.showSpeed === 'boolean'
            ? migrated.display.showSpeed
            : DEFAULT_CONFIG.display.showSpeed,
        showTokenBreakdown: typeof migrated.display?.showTokenBreakdown === 'boolean'
            ? migrated.display.showTokenBreakdown
            : DEFAULT_CONFIG.display.showTokenBreakdown,
        showUsage: typeof migrated.display?.showUsage === 'boolean'
            ? migrated.display.showUsage
            : DEFAULT_CONFIG.display.showUsage,
        usageValue: validateUsageValue(migrated.display?.usageValue)
            ? migrated.display.usageValue
            : DEFAULT_CONFIG.display.usageValue,
        usageBarEnabled: typeof migrated.display?.usageBarEnabled === 'boolean'
            ? migrated.display.usageBarEnabled
            : DEFAULT_CONFIG.display.usageBarEnabled,
        showResetLabel: typeof migrated.display?.showResetLabel === 'boolean'
            ? migrated.display.showResetLabel
            : DEFAULT_CONFIG.display.showResetLabel,
        usageCompact: typeof migrated.display?.usageCompact === 'boolean'
            ? migrated.display.usageCompact
            : DEFAULT_CONFIG.display.usageCompact,
        showTools: typeof migrated.display?.showTools === 'boolean'
            ? migrated.display.showTools
            : DEFAULT_CONFIG.display.showTools,
        showAgents: typeof migrated.display?.showAgents === 'boolean'
            ? migrated.display.showAgents
            : DEFAULT_CONFIG.display.showAgents,
        showTodos: typeof migrated.display?.showTodos === 'boolean'
            ? migrated.display.showTodos
            : DEFAULT_CONFIG.display.showTodos,
        showSessionName: typeof migrated.display?.showSessionName === 'boolean'
            ? migrated.display.showSessionName
            : DEFAULT_CONFIG.display.showSessionName,
        showClaudeCodeVersion: typeof migrated.display?.showClaudeCodeVersion === 'boolean'
            ? migrated.display.showClaudeCodeVersion
            : DEFAULT_CONFIG.display.showClaudeCodeVersion,
        showEffortLevel: typeof migrated.display?.showEffortLevel === 'boolean'
            ? migrated.display.showEffortLevel
            : DEFAULT_CONFIG.display.showEffortLevel,
        showMemoryUsage: typeof migrated.display?.showMemoryUsage === 'boolean'
            ? migrated.display.showMemoryUsage
            : DEFAULT_CONFIG.display.showMemoryUsage,
        showPromptCache: typeof migrated.display?.showPromptCache === 'boolean'
            ? migrated.display.showPromptCache
            : DEFAULT_CONFIG.display.showPromptCache,
        promptCacheTtlSeconds: validateDurationSeconds(migrated.display?.promptCacheTtlSeconds, DEFAULT_CONFIG.display.promptCacheTtlSeconds),
        showSessionTokens: typeof migrated.display?.showSessionTokens === 'boolean'
            ? migrated.display.showSessionTokens
            : DEFAULT_CONFIG.display.showSessionTokens,
        showOutputStyle: typeof migrated.display?.showOutputStyle === 'boolean'
            ? migrated.display.showOutputStyle
            : DEFAULT_CONFIG.display.showOutputStyle,
        showSessionStartDate: typeof migrated.display?.showSessionStartDate === 'boolean'
            ? migrated.display.showSessionStartDate
            : DEFAULT_CONFIG.display.showSessionStartDate,
        showLastResponseAt: typeof migrated.display?.showLastResponseAt === 'boolean'
            ? migrated.display.showLastResponseAt
            : DEFAULT_CONFIG.display.showLastResponseAt,
        showCompactions: typeof migrated.display?.showCompactions === 'boolean'
            ? migrated.display.showCompactions
            : DEFAULT_CONFIG.display.showCompactions,
        mergeGroups: validateMergeGroups(migrated.display?.mergeGroups),
        autocompactBuffer: validateAutocompactBuffer(migrated.display?.autocompactBuffer)
            ? migrated.display.autocompactBuffer
            : DEFAULT_CONFIG.display.autocompactBuffer,
        contextWarningThreshold: validateContextThreshold(migrated.display?.contextWarningThreshold, DEFAULT_CONFIG.display.contextWarningThreshold),
        contextCriticalThreshold: validateContextThreshold(migrated.display?.contextCriticalThreshold, DEFAULT_CONFIG.display.contextCriticalThreshold),
        usageThreshold: validateThreshold(migrated.display?.usageThreshold, 100),
        sevenDayThreshold: validateThreshold(migrated.display?.sevenDayThreshold, 100),
        environmentThreshold: validateThreshold(migrated.display?.environmentThreshold, 100),
        externalUsagePath: validateOptionalPath(migrated.display?.externalUsagePath),
        externalUsageWritePath: validateOptionalPath(migrated.display?.externalUsageWritePath),
        externalUsageFreshnessMs: validateFreshnessMs(migrated.display?.externalUsageFreshnessMs),
        modelFormat: validateModelFormat(migrated.display?.modelFormat)
            ? migrated.display.modelFormat
            : DEFAULT_CONFIG.display.modelFormat,
        modelOverride: typeof migrated.display?.modelOverride === 'string'
            ? migrated.display.modelOverride.slice(0, 80)
            : DEFAULT_CONFIG.display.modelOverride,
        showProvider: typeof migrated.display?.showProvider === 'boolean'
            ? migrated.display.showProvider
            : DEFAULT_CONFIG.display.showProvider,
        providerName: typeof migrated.display?.providerName === 'string'
            ? migrated.display.providerName.trim().slice(0, 40)
            : DEFAULT_CONFIG.display.providerName,
        customLine: typeof migrated.display?.customLine === 'string'
            ? migrated.display.customLine.slice(0, 80)
            : DEFAULT_CONFIG.display.customLine,
        timeFormat: validateTimeFormat(migrated.display?.timeFormat)
            ? migrated.display.timeFormat
            : DEFAULT_CONFIG.display.timeFormat,
    };
    const colors = {
        context: validateColorValue(migrated.colors?.context)
            ? migrated.colors.context
            : DEFAULT_CONFIG.colors.context,
        usage: validateColorValue(migrated.colors?.usage)
            ? migrated.colors.usage
            : DEFAULT_CONFIG.colors.usage,
        warning: validateColorValue(migrated.colors?.warning)
            ? migrated.colors.warning
            : DEFAULT_CONFIG.colors.warning,
        usageWarning: validateColorValue(migrated.colors?.usageWarning)
            ? migrated.colors.usageWarning
            : DEFAULT_CONFIG.colors.usageWarning,
        critical: validateColorValue(migrated.colors?.critical)
            ? migrated.colors.critical
            : DEFAULT_CONFIG.colors.critical,
        model: validateColorValue(migrated.colors?.model)
            ? migrated.colors.model
            : DEFAULT_CONFIG.colors.model,
        project: validateColorValue(migrated.colors?.project)
            ? migrated.colors.project
            : DEFAULT_CONFIG.colors.project,
        git: validateColorValue(migrated.colors?.git)
            ? migrated.colors.git
            : DEFAULT_CONFIG.colors.git,
        gitBranch: validateColorValue(migrated.colors?.gitBranch)
            ? migrated.colors.gitBranch
            : DEFAULT_CONFIG.colors.gitBranch,
        label: validateColorValue(migrated.colors?.label)
            ? migrated.colors.label
            : DEFAULT_CONFIG.colors.label,
        labelTitle: validateColorValue(migrated.colors?.labelTitle)
            ? migrated.colors.labelTitle
            : validateColorValue(migrated.colors?.label)
                ? migrated.colors.label
                : DEFAULT_CONFIG.colors.labelTitle,
        labelValue: validateColorValue(migrated.colors?.labelValue)
            ? migrated.colors.labelValue
            : validateColorValue(migrated.colors?.label)
                ? migrated.colors.label
                : DEFAULT_CONFIG.colors.labelValue,
        custom: validateColorValue(migrated.colors?.custom)
            ? migrated.colors.custom
            : DEFAULT_CONFIG.colors.custom,
        barFilled: validateBarChar(migrated.colors?.barFilled)
            ? migrated.colors.barFilled
            : DEFAULT_CONFIG.colors.barFilled,
        barEmpty: validateBarChar(migrated.colors?.barEmpty)
            ? migrated.colors.barEmpty
            : DEFAULT_CONFIG.colors.barEmpty,
        contextBands: validateColorBands(migrated.colors?.contextBands),
        usageBands: validateColorBands(migrated.colors?.usageBands),
    };
    return { language, rows, rowOverflow, activityLine, showSeparators, pathLevels, maxWidth, elementOrder, gitStatus, display, colors };
}
export async function loadConfig() {
    const configPath = getConfigPath();
    try {
        if (!fs.existsSync(configPath)) {
            return mergeConfig({});
        }
        const content = fs.readFileSync(configPath, 'utf-8');
        const userConfig = JSON.parse(content);
        return mergeConfig(userConfig);
    }
    catch {
        return mergeConfig({});
    }
}
//# sourceMappingURL=config.js.map