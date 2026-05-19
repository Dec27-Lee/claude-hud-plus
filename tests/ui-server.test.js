import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startUiServer } from '../dist/ui/server.js';

test('UI server serves health, static files, and protects write APIs', async () => {
  const staticDir = mkdtempSync(join(tmpdir(), 'hud-ui-static-'));
  writeFileSync(join(staticDir, 'index.html'), '<div id="app">ok</div>');
  const handle = await startUiServer({ port: 0, staticDir, token: 'test-token', writeState: false });
  try {
    const health = await fetch(`http://${handle.host}:${handle.port}/api/health`);
    assert.equal(health.status, 200);

    const page = await fetch(`http://${handle.host}:${handle.port}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /ok/);

    const unauthorized = await fetch(`http://${handle.host}:${handle.port}/api/config/save`, {
      method: 'POST',
      body: JSON.stringify({ draft: {}, confirm: true }),
    });
    assert.equal(unauthorized.status, 401);

    const preview = await fetch(`http://${handle.host}:${handle.port}/api/config/preview?token=test-token`, {
      method: 'POST',
      body: JSON.stringify({ config: { rows: [['model']] }, terminalWidth: 60 }),
      headers: { 'content-type': 'application/json' },
    });
    assert.equal(preview.status, 200);
    const data = await preview.json();
    assert.ok(data.plainText.length > 0);
  } finally {
    await new Promise(resolve => handle.server.close(resolve));
    rmSync(staticDir, { recursive: true, force: true });
  }
});
