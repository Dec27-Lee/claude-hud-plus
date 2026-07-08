import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVITY_ITEM_KEYS, ACTIVITY_WARNING_KEYS, CONFIG_FIELD_REGISTRY, COMMAND_REGISTRY, ITEM_CONFIG_PATHS, ROW_ITEM_KEYS, ROW_ITEM_REGISTRY } from '../dist/ui/schema/index.js';
import { DEFAULT_CONFIG } from '../dist/config.js';

test('UI row registry covers every row item key', () => {
  for (const key of ROW_ITEM_KEYS) {
    assert.ok(ROW_ITEM_REGISTRY[key], `missing row item metadata for ${key}`);
  }
});

test('UI activity registry covers activity toggles and warnings', () => {
  const paths = new Set(CONFIG_FIELD_REGISTRY.map(field => field.configPath));
  for (const key of ACTIVITY_ITEM_KEYS) {
    assert.ok(paths.has(`activityLine.items.${key}`), `missing activity item ${key}`);
  }
  for (const key of ACTIVITY_WARNING_KEYS) {
    assert.ok(paths.has(`activityLine.warnings.${key}`), `missing activity warning ${key}`);
  }
});

test('UI registries cover commands and default rows', () => {
  assert.ok(COMMAND_REGISTRY.setup);
  assert.ok(COMMAND_REGISTRY.configure);
  assert.ok(COMMAND_REGISTRY.ui);
  const rowKeys = new Set(Object.keys(ROW_ITEM_REGISTRY));
  assert.equal(DEFAULT_CONFIG.rows.flat().every(item => rowKeys.has(item)), true);
});

test('UI schema exposes context window size override in context inspectors', () => {
  const paths = new Set(CONFIG_FIELD_REGISTRY.map(field => field.configPath));
  assert.ok(paths.has('display.contextWindowSizeOverride'));
  assert.ok(ITEM_CONFIG_PATHS.contextBar.includes('display.contextWindowSizeOverride'));
  assert.ok(ITEM_CONFIG_PATHS.contextValue.includes('display.contextWindowSizeOverride'));
});
