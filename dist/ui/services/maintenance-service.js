import { ACTIVITY_ITEM_KEYS, ACTIVITY_WARNING_KEYS, CONFIG_FIELD_REGISTRY, COMMAND_REGISTRY, RAW_JSON_ONLY_FIELD_PATHS, ROW_ITEM_KEYS, ROW_ITEM_REGISTRY, UI_FIELD_ENTRY_PATHS } from '../schema/index.js';
import { DEFAULT_CONFIG } from '../../config.js';
export function runMaintenanceChecks() {
    const rowRegistryKeys = new Set(Object.keys(ROW_ITEM_REGISTRY));
    const rowDetails = ROW_ITEM_KEYS.filter(key => !rowRegistryKeys.has(key));
    const fieldPaths = new Set(CONFIG_FIELD_REGISTRY.map(field => field.configPath));
    const activityItemDetails = ACTIVITY_ITEM_KEYS
        .map(key => `activityLine.items.${key}`)
        .filter(path => !fieldPaths.has(path));
    const activityWarningDetails = ACTIVITY_WARNING_KEYS
        .map(key => `activityLine.warnings.${key}`)
        .filter(path => !fieldPaths.has(path));
    const commandDetails = ['setup', 'configure', 'ui'].filter(key => !(key in COMMAND_REGISTRY));
    const uiEntryPaths = new Set([...UI_FIELD_ENTRY_PATHS, ...RAW_JSON_ONLY_FIELD_PATHS]);
    const missingUiEntries = CONFIG_FIELD_REGISTRY
        .map(field => field.configPath)
        .filter(path => !uiEntryPaths.has(path));
    return [
        { id: 'row-items', label: 'Row item registry 覆盖', ok: rowDetails.length === 0, details: rowDetails },
        { id: 'activity-items', label: 'Activity items 覆盖', ok: activityItemDetails.length === 0, details: activityItemDetails },
        { id: 'activity-warnings', label: 'Activity warnings 覆盖', ok: activityWarningDetails.length === 0, details: activityWarningDetails },
        { id: 'commands', label: 'Command registry 覆盖', ok: commandDetails.length === 0, details: commandDetails },
        { id: 'ui-field-entries', label: 'UI 配置入口覆盖', ok: missingUiEntries.length === 0, details: missingUiEntries },
        {
            id: 'defaults',
            label: '默认 rows 可被 registry 识别',
            ok: DEFAULT_CONFIG.rows.flat().every(item => rowRegistryKeys.has(item)),
            details: DEFAULT_CONFIG.rows.flat().filter(item => !rowRegistryKeys.has(item)),
        },
    ];
}
//# sourceMappingURL=maintenance-service.js.map