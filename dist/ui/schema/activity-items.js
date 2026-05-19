export const ACTIVITY_ITEM_KEYS = ['todos', 'agents', 'tools', 'sessionTime'];
export const ACTIVITY_WARNING_KEYS = ['usage', 'memory', 'environment', 'promptCache'];
export const ACTIVITY_FIELD_REGISTRY = [
    {
        key: 'activityLine.mode',
        label: '活动行模式',
        configPath: 'activityLine.mode',
        group: 'activity',
        ui: 'select',
        options: [
            { label: '自动', value: 'auto' },
            { label: '详情', value: 'details' },
            { label: '摘要', value: 'summary' },
        ],
    },
    {
        key: 'activityLine.maxWidthRatio',
        label: '自动收缩宽度比例',
        configPath: 'activityLine.maxWidthRatio',
        group: 'activity',
        ui: 'slider',
        advanced: true,
    },
    {
        key: 'activityLine.toolNameFormat',
        label: '工具名称格式',
        configPath: 'activityLine.toolNameFormat',
        group: 'activity',
        ui: 'select',
        options: [
            { label: '完整', value: 'full' },
            { label: '短名称', value: 'short' },
        ],
    },
    ...ACTIVITY_ITEM_KEYS.map(key => ({
        key: `activityLine.items.${key}`,
        label: `活动项：${key}`,
        configPath: `activityLine.items.${key}`,
        group: 'activity-items',
        ui: 'switch',
    })),
    ...ACTIVITY_WARNING_KEYS.map(key => ({
        key: `activityLine.warnings.${key}`,
        label: `活动告警：${key}`,
        configPath: `activityLine.warnings.${key}`,
        group: 'activity-warnings',
        ui: 'switch',
    })),
];
//# sourceMappingURL=activity-items.js.map