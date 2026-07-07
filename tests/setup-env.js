import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const testHome = mkdtempSync(join(tmpdir(), 'claude-hud-test-'));

process.env.HOME = testHome;
process.env.USERPROFILE = testHome;
delete process.env.CLAUDE_CONFIG_DIR;
delete process.env.ANTHROPIC_BASE_URL;
delete process.env.ANTHROPIC_API_BASE_URL;
delete process.env.CLAUDE_HUD_CONTEXT_WINDOW_SIZE;
delete process.env.CLAUDE_HUD_DISABLE;
delete process.env.CLAUDE_HUD_ALLOW_EXTRA_CMD;
delete process.env.CLAUDE_CODE_USE_BEDROCK;
delete process.env.CLAUDE_CODE_USE_VERTEX;
