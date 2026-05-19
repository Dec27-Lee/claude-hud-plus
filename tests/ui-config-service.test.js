import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createConfigDiff, readRawConfig, saveConfigDraft, validateConfigDraft } from '../dist/ui/services/config-service.js';
import { getConfigPath } from '../dist/config.js';

function withHome(fn) {
  const previousHome = process.env.HOME;
  const previousUserProfile = process.env.USERPROFILE;
  const previousConfigDir = process.env.CLAUDE_CONFIG_DIR;
  const home = mkdtempSync(join(tmpdir(), 'hud-ui-config-'));
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  delete process.env.CLAUDE_CONFIG_DIR;
  try {
    return fn(home);
  } finally {
    process.env.HOME = previousHome;
    process.env.USERPROFILE = previousUserProfile;
    if (previousConfigDir === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = previousConfigDir;
    rmSync(home, { recursive: true, force: true });
  }
}

test('readRawConfig reports missing config as empty object', () => withHome(() => {
  const raw = readRawConfig();
  assert.equal(raw.exists, false);
  assert.deepEqual(raw.rawObject, {});
  assert.equal(raw.parseError, null);
}));

test('saveConfigDraft preserves unknown fields and creates backup', () => withHome(() => {
  const configPath = getConfigPath();
  mkdirSync(join(configPath, '..'), { recursive: true });
  writeFileSync(configPath, JSON.stringify({ rows: [['model']], unknownField: true }, null, 2));
  const draft = { rows: [['model', 'contextBar']], unknownField: true, display: { customLine: 'hello' } };
  const diff = createConfigDiff({ rows: [['model']], unknownField: true }, draft);
  const result = saveConfigDraft({ draft, confirm: true, expectedDiffHash: diff.hash });
  assert.equal(result.effective.display.customLine, 'hello');
  const saved = JSON.parse(readFileSync(configPath, 'utf8'));
  assert.equal(saved.unknownField, true);
  assert.ok(result.backup);
  assert.equal(existsSync(result.backup.path), true);
}));

test('validateConfigDraft rejects non-object drafts', () => withHome(() => {
  const result = validateConfigDraft([]);
  assert.ok(result.diagnostics.errors.length > 0);
}));
