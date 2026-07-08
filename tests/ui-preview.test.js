import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeConfig } from '../dist/config.js';
import { renderToLines } from '../dist/render/index.js';
import { createPreviewContext, renderPreview } from '../dist/ui/services/preview-service.js';

test('renderToLines returns rendered HUD lines without console output', () => {
  const config = mergeConfig({ rows: [['model', 'contextBar', 'contextValue'], ['project', 'git']], rowOverflow: 'truncate' });
  const ctx = createPreviewContext(config);
  const lines = renderToLines(ctx, { width: 100 });
  assert.equal(Array.isArray(lines), true);
  assert.ok(lines.length >= 2);
  assert.match(lines.join('\n'), /Opus|claude/i);
});

test('createPreviewContext applies context window size override from config', () => {
  const config = mergeConfig({
    rows: [['contextValue']],
    display: { contextValue: 'both', contextWindowSizeOverride: 540000 },
  });
  const ctx = createPreviewContext(config);
  const lines = renderToLines(ctx, { width: 100 });
  assert.match(lines.join('\n'), /64% \(344k\/540k\)/);
});

test('renderPreview uses draft config and respects terminal width', () => {
  const result = renderPreview({ config: { rows: [['model', 'contextBar', 'contextValue']], rowOverflow: 'truncate' }, terminalWidth: 32 });
  assert.equal(result.width, 32);
  assert.equal(result.lines.length, 1);
  assert.ok(result.plainText.length > 0);
  assert.match(result.html, /<pre/);
  assert.match(result.html, /<span style=/);
});

test('renderPreview includes compactions row sample when enabled', () => {
  const result = renderPreview({
    config: {
      rows: [['compactions']],
      rowOverflow: 'truncate',
      display: { showCompactions: true },
    },
    terminalWidth: 80,
  });

  assert.equal(result.plainText, 'Compactions: 2');
});
