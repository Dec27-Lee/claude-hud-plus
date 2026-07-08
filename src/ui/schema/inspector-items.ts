export const USAGE_DETAIL_FIELD_PATHS = [
  'display.usageValue',
  'display.usageBarEnabled',
  'display.usageCompact',
  'display.showResetLabel',
  'display.usageThreshold',
  'display.sevenDayThreshold',
  'display.timeFormat',
  'display.externalUsagePath',
  'display.externalUsageWritePath',
  'display.externalUsageFreshnessMs',
] as const;

export const ITEM_CONFIG_PATHS: Record<string, readonly string[]> = {
  model: ['display.modelFormat', 'display.showEffortLevel', 'display.showProvider', 'display.providerName', 'display.modelOverride'],
  contextBar: ['display.contextWindowSizeOverride', 'display.autocompactBuffer', 'display.contextWarningThreshold', 'display.contextCriticalThreshold'],
  contextValue: ['display.contextValue', 'display.contextWindowSizeOverride', 'display.autocompactBuffer', 'display.contextWarningThreshold', 'display.contextCriticalThreshold'],
  project: ['pathLevels'],
  git: ['gitStatus.showDirty', 'gitStatus.showAheadBehind', 'gitStatus.showFileStats', 'gitStatus.branchOverflow', 'gitStatus.pushWarningThreshold', 'gitStatus.pushCriticalThreshold'],
  addedDirs: ['display.addedDirsLayout'],
  sessionTokens: [],
  usage: USAGE_DETAIL_FIELD_PATHS,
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
    ...USAGE_DETAIL_FIELD_PATHS,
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

export const ROW_PRESENCE_FIELD_PATHS: Record<string, readonly string[]> = {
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

const BUILDER_GLOBAL_FIELD_PATHS = [
  'rows',
  'rowOverflow',
  'maxWidth',
] as const;

const COLOR_WORKBENCH_FIELD_PATHS = [
  'colors.labelTitle',
  'colors.labelValue',
  'colors.warning',
  'colors.critical',
  'colors.model',
  'colors.project',
  'colors.git',
  'colors.gitBranch',
  'colors.context',
  'colors.barFilled',
  'colors.barEmpty',
  'colors.contextBands',
  'colors.usage',
  'colors.usageWarning',
  'colors.usageBands',
  'colors.custom',
] as const;

export const RAW_JSON_ONLY_FIELD_PATHS = [
  'language',
  'display.showTokenBreakdown',
  'display.showCost',
  'display.showDuration',
  'display.showSpeed',
  'display.showSessionName',
  'display.showClaudeCodeVersion',
  'display.mergeGroups',
] as const;

export const UI_FIELD_ENTRY_PATHS = Array.from(new Set([
  ...BUILDER_GLOBAL_FIELD_PATHS,
  ...COLOR_WORKBENCH_FIELD_PATHS,
  ...Object.values(ITEM_CONFIG_PATHS).flat(),
  ...Object.values(ROW_PRESENCE_FIELD_PATHS).flat(),
]));
