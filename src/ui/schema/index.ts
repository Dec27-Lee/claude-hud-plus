export type { CommandSchema, ConfigFieldSchema, ConfigFieldOption, RowItemSchema } from './types.js';
export { ACTIVITY_FIELD_REGISTRY, ACTIVITY_ITEM_KEYS, ACTIVITY_WARNING_KEYS } from './activity-items.js';
export { COLOR_FIELD_REGISTRY } from './color-items.js';
export { COMMAND_REGISTRY } from './command-items.js';
export { DISPLAY_FIELD_REGISTRY } from './display-items.js';
export { GIT_FIELD_REGISTRY } from './git-items.js';
export { ROW_ITEM_KEYS, ROW_ITEM_REGISTRY } from './row-items.js';
export { ITEM_CONFIG_PATHS, RAW_JSON_ONLY_FIELD_PATHS, ROW_PRESENCE_FIELD_PATHS, UI_FIELD_ENTRY_PATHS, USAGE_DETAIL_FIELD_PATHS } from './inspector-items.js';

import { ACTIVITY_FIELD_REGISTRY } from './activity-items.js';
import { COLOR_FIELD_REGISTRY } from './color-items.js';
import { DISPLAY_FIELD_REGISTRY } from './display-items.js';
import { GIT_FIELD_REGISTRY } from './git-items.js';

export const CONFIG_FIELD_REGISTRY = [
  ...DISPLAY_FIELD_REGISTRY,
  ...ACTIVITY_FIELD_REGISTRY,
  ...GIT_FIELD_REGISTRY,
  ...COLOR_FIELD_REGISTRY,
];
