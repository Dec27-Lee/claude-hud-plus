# Claude HUD Plus

Claude HUD Plus is an enhanced Claude Code statusline based on the official Claude HUD, focused on API router model visibility, long-session diagnostics, and stable display across terminal environments.

A Claude Code plugin that shows what's happening — context usage, active tools, running agents, and todo progress. Always visible below your input.

<img width="1785" height="1349" alt="image" src="https://github.com/user-attachments/assets/6924c0e1-70f6-42d2-8166-862d30e8ee75" />


> 🌐 English | [中文文档](README.md)

## Plus additions

Claude HUD Plus keeps the upstream Claude HUD codebase as its baseline, then adds source-level support for router-heavy and long-running Claude Code sessions:

- **Routed model display**: when Claude Code's `ANTHROPIC_BASE_URL` / `ANTHROPIC_API_BASE_URL` matches the `HOST` / `PORT` in the CCR config, the HUD reads the actual model selected by the router from the current session's `ccr-model.json`.
- **Context window override**: set `display.contextWindowSizeOverride` in the UI to override the HUD-only context window used for display/calculation; `CLAUDE_HUD_CONTEXT_WINDOW_SIZE=270000` can still override it temporarily (environment wins).
- **Terminal width stability**: terminal width is detected dynamically by default; set `maxWidth` to a positive number to render at a fixed width.
- **Upstream v0.3 sync**: session-level disable, explicit opt-in for `--extra-cmd`, external usage snapshot read/write, provider labels, compaction count, Opus 4.5+ pricing, and transcript-growth speed fallback.

Routed model display does not require a manual enable/disable switch. The HUD compares Claude Code's current request URL with the CCR listener in `~/.claude-code-router/config.json`; it only reads the current session's router model state when the current session is confirmed to be using CCR. Before the first routed request in a fresh session, the model component shows `Routing...`; after token activity begins, a missing session state file shows `CCR model hook missing: run /claude-hud-plus:setup` instead of misleadingly showing Claude Code's requested model as the routed model.

Optional environment variables:

```bash
# Temporarily override the displayed context window size (wins over display.contextWindowSizeOverride)
CLAUDE_HUD_CONTEXT_WINDOW_SIZE=270000

# Disable HUD output for the current session (1/true/yes/on are accepted)
CLAUDE_HUD_DISABLE=1

# Allow local --extra-cmd execution; without this opt-in --extra-cmd is ignored
CLAUDE_HUD_ALLOW_EXTRA_CMD=1
```

The router layer must write session-level state files for the HUD to show actual routed models. Claude HUD Plus reads this contract but does not silently patch global `node_modules` or router bundles by default. To enable the CCR session-model hook, run `/claude-hud-plus:setup` and confirm the prompt.

## Install

Inside a Claude Code instance, run the following commands:

**Step 1: Add the marketplace**
```
/plugin marketplace add Dec27-Lee/claude-plugins-vault
```

**Step 2: Install the plugin**

<details>
<summary><strong>⚠️ Linux users: Click here first</strong></summary>

On Linux, `/tmp` is often a separate filesystem (tmpfs), which causes plugin installation to fail with:
```
EXDEV: cross-device link not permitted
```

**Fix**: Set TMPDIR before installing:
```bash
mkdir -p ~/.cache/tmp && TMPDIR=~/.cache/tmp claude
```

Then run the install command below in that session. This is a [Claude Code platform limitation](https://github.com/anthropics/claude-code/issues/14799).

</details>

```
/plugin install claude-hud-plus
```

After that, reload plugins:

```
/reload-plugins
```


**Step 3: Configure the statusline**
```
/claude-hud-plus:setup
```

<details>
<summary><strong>⚠️ Windows users: Click here if setup says no JavaScript runtime was found</strong></summary>

On Windows, Node.js LTS is the supported runtime for Claude HUD setup. If setup says no JavaScript runtime was found, install Node.js for your shell first:
```powershell
winget install OpenJS.NodeJS.LTS
```
Then restart your shell and run `/claude-hud-plus:setup` again.

</details>

Done! Restart Claude Code to load the new statusLine config, then the HUD will appear.

On Windows, make that a full Claude Code restart after setup writes the new `statusLine` config.

---

## What is Claude HUD?

Claude HUD gives you better insights into what's happening in your Claude Code session.

| What You See | Why It Matters |
|--------------|----------------|
| **Project path** | Know which project you're in (configurable 1-3 directory levels) |
| **Context health** | Know exactly how full your context window is before it's too late |
| **Tool activity** | Watch Claude read, edit, and search files as it happens |
| **Agent tracking** | See which subagents are running and what they're doing |
| **Todo progress** | Track task completion in real-time |

## What You See

### Default (4 configurable rows)
```
[Opus] █████░░░░░ 45% (90k/270k)
my-project git:(main*)
Tokens 145.2M (in: 11.4M, out: 378k, cache: 133.4M)
◐ Edit: auth.ts | ◐ explore [haiku]: Finding auth code | ▸ Fix authentication bug (2/5)
```
- **Line 1** — Model, context bar, and context value
- **Line 2** — Project path, added workspace directories, and git branch (when no `/add-dir` entries exist, only project + Git are shown)
- **Line 3** — Cumulative session tokens
- **Line 4** — Tool activity, Agent status, and todo progress when active

The layout is defined by `rows` in `config.json`, so you can choose how many lines to render and which components appear on each line. The default fourth line uses the `activity` combo component, controlled by the top-level `activityLine` config. Claude Code's native permission-mode prompt, such as bypass permissions, is not rendered by the HUD. The default Plus profile keeps standalone usage limits hidden; enable usage inside `activityLine.warnings.usage`, or add `"usage"` to `rows` and enable `display.showUsage` for a standalone usage component.

---

## How It Works

Claude HUD uses Claude Code's native **statusline API** — no separate window, no tmux required, works in any terminal.

```
Claude Code → stdin JSON → claude-hud-plus → stdout → displayed in your terminal
           ↘ transcript JSONL (tools, agents, todos)
```

**Key features:**
- Native token data from Claude Code (not estimated)
- Scales with Claude Code's reported context window size, including newer 1M-context sessions; the HUD-only display/calculation limit can also be set explicitly in the UI
- Parses the transcript for tool/agent activity
- Updates every ~300ms

---

## Configuration

Customize your HUD anytime:

```
/claude-hud-plus:configure
```

To manage configuration, preview the HUD, inspect diagnostics, and view backups from a local page, start the configuration console:

```
/claude-hud-plus:ui
```

The page listens only on `127.0.0.1` and uses a one-time token. Writes show a diff and create a backup before saving.

The local console includes a drag-and-drop layout editor, real HUD preview, component inspector, raw JSON modal, backups, guided diagnostics, manual, and changelog. Component cards show both the readable label and the original component key used in `rows`.

The guided flow handles row layout, language, and common display toggles. Advanced overrides such as
custom colors, thresholds, and the context window limit can also be edited in the local configuration console; direct config-file edits remain supported:

- **First time setup**: Choose a preset (Full/Essential/Minimal), pick a label language, then fine-tune individual elements
- **Customize anytime**: Toggle items on/off, adjust git display style, update `rows`, or change label language
- **Preview before saving**: See exactly how your HUD will look before committing changes

### Presets

| Preset | What's Shown |
|--------|--------------|
| **Full** | Everything enabled — tools, agents, todos, git, usage, duration |
| **Essential** | Activity lines + git status, minimal info clutter |
| **Minimal** | Core only — just model name and context bar |

After choosing a preset, you can turn individual elements on or off.

### Manual Configuration

Edit `~/.claude/plugins/claude-hud-plus/config.json` directly for advanced settings such as `rows`, `rowOverflow`, `activityLine`, `colors.*`,
`pathLevels`, `maxWidth`, threshold overrides, `display.timeFormat`, and `display.promptCacheTtlSeconds`. Running `/claude-hud-plus:configure`
preserves those manual settings while still letting you change `language`, row layout, and the common
guided toggles.

Chinese HUD labels are available as an explicit opt-in. English stays the default unless you choose `中文` in `/claude-hud-plus:configure` or set `language` in config.

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `language` | `en` \| `zh` | `en` | HUD label language. English is the default; set `zh` to enable Chinese labels. |
| `rows` | string[][] | `[["model","contextBar","contextValue"],["project","addedDirs","git"],["sessionTokens"],["activity"]]` | HUD row layout. The outer array defines lines; each inner array defines components on that line; `"activity"` is the activity combo component. |
| `rowOverflow` | `truncate` \| `wrap` | `truncate` | Truncate overlong rows, or wrap at supported separator boundaries. |
| `activityLine.mode` | `auto` \| `details` \| `summary` | `auto` | Display mode for the `"activity"` combo component; `auto` falls back to summary when details exceed the width limit. |
| `activityLine.maxWidthRatio` | number | `0.9` | Maximum share of terminal width used by activity details in `auto` mode before summary fallback. |
| `activityLine.toolNameFormat` | `short` \| `full` | `short` | Whether to shorten MCP tool names inside the activity line, e.g. `mcp__chrome-devtools__take_snapshot` → `chrome.snapshot`. |
| `activityLine.items.*` | boolean | see defaults | Toggles activity-line items: `todos`, `agents`, `tools`, and `sessionTime`. |
| `activityLine.warnings.*` | boolean | see defaults | Toggles activity-line warnings: `usage`, `memory`, `environment`, and `promptCache`. |
| `pathLevels` | 1-3 | 1 | Directory levels to show in project path |
| `maxWidth` | number \| `null` | `null` | Fixed render width; positive numbers render at that column width, while `null`, `0`, or invalid values use the actual terminal width automatically |
| `elementOrder` | string[] | legacy | Internal compatibility field for the old expanded layout. New configs should use `rows`. |
| `display.mergeGroups` | string[][] | legacy | Internal compatibility field for the old expanded layout. New configs should use `rows` to group components. |
| `gitStatus.enabled` | boolean | true | Show git branch in HUD |
| `gitStatus.showDirty` | boolean | true | Show `*` for uncommitted changes |
| `gitStatus.showAheadBehind` | boolean | false | Show `↑N ↓N` for ahead/behind remote |
| `gitStatus.pushWarningThreshold` | number | 0 | Color the ahead count with the warning color at or above this unpushed-commit count (`0` disables it) |
| `gitStatus.pushCriticalThreshold` | number | 0 | Color the ahead count with the critical color at or above this unpushed-commit count (`0` disables it) |
| `gitStatus.showFileStats` | boolean | false | Show file change counts `!M +A ✘D ?U` |
| `gitStatus.branchOverflow` | `truncate` \| `wrap` | `truncate` | Keep current truncation behavior or let the git block wrap onto its own line boundary when possible |
| `display.showModel` | boolean | true | Show model name `[Opus]` |
| `display.showEffortLevel` | boolean | true | Show the current thinking effort inside the model badge, for example `[gpt-5.5 ✶ high]` |
| `display.showProvider` | boolean | false | Put the provider label before the model, for example `[Bedrock | Opus]` or `[openrouter | gpt-5.5 ✶ high]` |
| `display.providerName` | string | `""` | Manual provider label; when empty, HUD uses detected Bedrock / Vertex / Enterprise / CCR provider values |
| `display.modelFormat` | `full` \| `compact` \| `short` | `full` | Controls Claude model-name trimming; custom router IDs may remain unchanged |
| `display.modelOverride` | string | `""` | Force a fixed model name; useful when CCR/custom router names need a stable display override |
| `display.showAddedDirs` | boolean | true | Show extra workspace directories from `/add-dir` (e.g. `+sparkle +lib-foo`); empty array renders nothing. In both layouts at most 5 dirs render (overflow shown as `+N more`) and basenames are truncated to 24 chars with `…` |
| `display.addedDirsLayout` | `inline` \| `line` | `inline` | `inline` puts dirs next to the project name with a `+name` prefix per dir; `line` renders them on a separate `Added dirs: name1, name2` line (no `+` prefix, comma-separated) |
| `display.showContextBar` | boolean | true | Show visual context bar `████░░░░░░` |
| `display.contextValue` | `percent` \| `tokens` \| `remaining` \| `both` | `both` | Context display format (`45%`, `45k/200k`, `55%` remaining, or `45% (45k/200k)`) |
| `display.contextWindowSizeOverride` | number \| null | `null` | Optional positive integer token count that overrides the HUD's displayed/calculated `context_window_size`; it does not change Claude Code's or the model's real context window. `CLAUDE_HUD_CONTEXT_WINDOW_SIZE` has higher priority |
| `display.showConfigCounts` | boolean | false | Show CLAUDE.md, rules, MCPs, hooks counts |
| `display.showCost` | boolean | false | Show session cost using Claude Code's native `cost.total_cost_usd` when available, with a local estimate fallback for direct Anthropic sessions |
| `display.showOutputStyle` | boolean | false | Show the active Claude Code `outputStyle` from settings files as `style: <name>` |
| `display.showDuration` | boolean | false | Show session duration `⏱️ 5m` |
| `display.showSpeed` | boolean | false | Show output token speed `out: 42.1 tok/s` |
| `display.showUsage` | boolean | false | Show Claude subscriber usage limits when available |
| `display.usageValue` | `percent` \| `remaining` | `percent` | Usage display format (`25%` used, or `75%` remaining) |
| `display.usageBarEnabled` | boolean | true | Display usage as visual bar instead of text |
| `display.usageCompact` | boolean | false | Display usage in a shorter text form such as `5h: 25% (1h 30m)`; takes precedence over `display.usageBarEnabled` |
| `display.showResetLabel` | boolean | true | Show the `resets in` prefix before usage countdowns |
| `display.timeFormat` | `relative` \| `absolute` \| `both` | `relative` | How reset times are shown in usage windows: countdown only (`resets in 2h 30m`), wall-clock time (`resets at 14:30`), or both (`resets in 2h 30m, at 14:30`) |
| `display.sevenDayThreshold` | 0-100 | 0 | Show 7-day usage when >= threshold (0 = always) |
| `display.externalUsagePath` | string | `""` | Optional absolute path to a local usage snapshot; used as a fallback when stdin is missing and to fill missing 7-day usage or balance labels |
| `display.externalUsageWritePath` | string | `""` | Optional absolute `.json` path to write stdin `rate_limits` as a private local snapshot; the parent directory must already exist |
| `display.externalUsageFreshnessMs` | number | `300000` | Maximum allowed age for the external usage snapshot before it is ignored |
| `display.showTokenBreakdown` | boolean | true | Show token details at high context (85%+) |
| `display.showTools` | boolean | true | Show the standalone `"tools"` row item when `rows` uses it directly; does not affect the `activity` combo component |
| `display.showAgents` | boolean | true | Show the standalone `"agents"` row item when `rows` uses it directly; does not affect the `activity` combo component |
| `display.showTodos` | boolean | true | Show the standalone `"todos"` row item when `rows` uses it directly; does not affect the `activity` combo component |
| `display.showSessionName` | boolean | false | Show session slug or custom title from `/rename` |
| `display.showSessionTokens` | boolean | true | Show cumulative session tokens; the default third row uses this component |
| `display.showSessionStartDate` | boolean | false | Show the transcript session start timestamp |
| `display.showLastResponseAt` | boolean | false | Show how long ago the last assistant response was written |
| `display.showCompactions` | boolean | false | Show the session compact boundary count when `rows` includes `"compactions"` |
| `display.showClaudeCodeVersion` | boolean | false | Show the installed Claude Code version, e.g. `CC v2.1.81` |
| `display.showMemoryUsage` | boolean | false | Show an approximate system RAM usage row when `"memory"` is included in `rows` |
| `display.showPromptCache` | boolean | false | Show a prompt cache countdown based on the last assistant response timestamp in the transcript |
| `display.promptCacheTtlSeconds` | number | `300` | Prompt cache TTL in seconds. Keep the default for Pro, set `3600` for Max |
| `colors.context` | color value | `#22D3EE` | Base color for the context bar and context percentage |
| `colors.usage` | color value | `brightBlue` | Base color for usage bars and percentages below warning thresholds |
| `colors.warning` | color value | `#F59E0B` | Warning color for context thresholds and usage warning text |
| `colors.usageWarning` | color value | `brightMagenta` | Warning color for usage bars and percentages near their threshold |
| `colors.critical` | color value | `#F43F5E` | Critical color for limit-reached states and critical thresholds |
| `colors.model` | color value | `#38BDF8` | Color for the model badge such as `[Opus]` |
| `colors.project` | color value | `#FBBF24` | Color for the project path |
| `colors.git` | color value | `#C084FC` | Color for git wrapper text such as `git:(` and `)` |
| `colors.gitBranch` | color value | `#22D3EE` | Color for the git branch and branch status text |
| `colors.label` | color value | `dim` | Color for labels and secondary metadata such as `Context`, `Usage`, counts, and progress text |
| `colors.custom` | color value | `208` | Color for the optional custom line |
| `colors.barFilled` | string | `█` | Character used for the filled portion of progress bars |
| `colors.barEmpty` | string | `░` | Character used for the empty portion of progress bars |
| `colors.contextBands` | color band[] | `[]` | Optional context color bands such as `{ "min": 70, "color": "yellow" }`; when present, these override `context` / `warning` / `critical` for context bars |
| `colors.usageBands` | color band[] | `[]` | Optional usage color bands; when present, these override `usage` / `usageWarning` / `critical` for usage bars |

`colors.barFilled` and `colors.barEmpty` accept a single visible grapheme. Control characters, invisible format characters (bidi controls, zero-width joiners, variation selectors), line/paragraph separators, and noncharacters are rejected. Wide characters (emoji, CJK) may affect bar alignment depending on the terminal.

Supported color names: `dim`, `red`, `green`, `yellow`, `magenta`, `cyan`, `brightBlue`, `brightMagenta`. You can also use a 256-color number (`0-255`) or hex (`#rrggbb`). Color bands accept the same color values, filter invalid entries, de-duplicate repeated `min` values, and are sorted from highest `min` to lowest before rendering.

`display.showMemoryUsage` is fully opt-in; add `"memory"` to `rows` to render it. It reports approximate system RAM usage from the local machine, not precise memory pressure inside Claude Code or a specific process. The number may overstate actual pressure because reclaimable OS cache and buffers can still be counted as used memory.

`display.showCost` is fully opt-in. ClaudeHUD prefers the native `cost.total_cost_usd` field that Claude Code provides on stdin when it is available. If that field is absent or invalid for a direct Anthropic session, ClaudeHUD falls back to the existing local transcript-based estimate so the cost line still works on older payloads. The native field is absent before the first API response in a session, so the cost display may stay hidden until then. ClaudeHUD also keeps the cost hidden for known routed providers such as Bedrock and Vertex AI, because cloud-provider billed sessions may report `$0.00` or omit the field even though the session was not literally free.

`display.showPromptCache` is fully opt-in. When enabled, ClaudeHUD looks at the timestamp of the last assistant response in the local transcript and shows a live countdown until the prompt cache expires. The default TTL is 5 minutes (`300` seconds). Set `display.promptCacheTtlSeconds` to `3600` if you want a 1-hour Max-style window. If the transcript does not have an assistant timestamp yet, the cache element stays hidden.

### Usage Limits

Usage data is available by default when Claude Code provides subscriber `rate_limits` data on stdin. The default four-line layout can show it inside the activity line via `activityLine.warnings.usage`; to render it as a standalone component, include `"usage"` in `rows`, for example as its own row or beside the context components.

Set `display.usageValue` to `remaining` to show quota left instead of quota used. Warning colors and 7-day threshold checks still use the underlying used percentage.

ClaudeHUD prefers the official statusline stdin payload. If `rate_limits` are missing, you can opt into a local sidecar fallback by setting `display.externalUsagePath` to an absolute JSON snapshot written by another tool such as a proxy. When stdin and a fresh snapshot both exist, the 5-hour window stays sourced from stdin; HUD only fills missing 7-day usage or `balance_label` from the snapshot.

The fallback snapshot must be fresh enough (`display.externalUsageFreshnessMs`) and include valid `updated_at`, plus a `five_hour` window, `seven_day` window, or `balance_label`. `balance_label` is optional text for prepaid provider balances; it is trimmed, length-limited, and sanitized before display. Invalid JSON, stale files, relative paths, or invalid timestamps are ignored quietly.

Set `display.externalUsageWritePath` to an absolute `.json` path if you want this HUD instance to write Claude Code stdin `rate_limits` for another terminal or sidecar process. The parent directory must already exist; the HUD writes a best-effort private atomic snapshot and ignores relative paths, non-JSON paths, or missing parent directories.

Free/weekly-only accounts render the weekly window by itself instead of showing a ghost `5h: --` placeholder.

The 7-day percentage appears when it reaches `display.sevenDayThreshold` (default 0%, so it shows whenever data is available):

```
Context █████░░░░░ 45% │ Usage ██░░░░░░░░ 25% (1h 30m / 5h) | ██████████ 85% (2d / 7d)
```

To disable, set `display.showUsage` to `false`.

Reset times use relative countdowns by default. Set `display.timeFormat` to `absolute` for wall-clock
times or `both` to show both forms. This setting is manual-only today; `/claude-hud-plus:configure`
preserves it without editing it.

Set `display.showResetLabel` to `false` if you want shorter usage countdowns such as `(3h 17m)` instead of `(resets in 3h 17m)`.

Set `display.usageCompact` to `true` if you want the shorter usage-only form, for example `5h: 25% (1h 30m)`. Compact usage takes precedence over `display.usageBarEnabled`.

**Requirements:**
- Claude Code must include subscriber `rate_limits` data on stdin for the current session
- Not available for API-key-only users

**Troubleshooting:** If usage doesn't appear:
- Ensure you're logged in with a Claude subscriber account (not API key)
- Check `display.showUsage` is not set to `false` in config
- API users see no usage display (they have pay-per-token, not rate limits)
- AWS Bedrock models display `Bedrock` and hide usage limits (usage is managed in AWS)
- Google Vertex AI models display `Vertex` and hide cost estimates (pricing differs from Anthropic direct)
- Claude Code may leave `rate_limits` empty until after the first model response in a session
- Some Claude Code builds and subscription tiers may still omit `rate_limits`, even after the first response
- If you configured `display.externalUsagePath`, ClaudeHUD will try that local snapshot before hiding usage
- ClaudeHUD never falls back to credential scraping or undocumented API calls

Example fallback snapshot:

```json
{
  "updated_at": "2026-04-20T12:00:00.000Z",
  "five_hour": {
    "used_percentage": 42,
    "resets_at": "2026-04-20T15:00:00.000Z"
  },
  "seven_day": {
    "used_percentage": 84,
    "resets_at": "2026-04-27T12:00:00.000Z"
  }
}
```

### Default Configuration Example

After initialization, Claude HUD Plus uses this as the default `~/.claude/plugins/claude-hud-plus/config.json`:

```json
{
  "language": "en",
  "rows": [
    ["model", "contextBar", "contextValue"],
    ["project", "addedDirs", "git"],
    ["sessionTokens"],
    ["activity"]
  ],
  "rowOverflow": "truncate",
  "activityLine": {
    "mode": "auto",
    "maxWidthRatio": 0.9,
    "toolNameFormat": "short",
    "items": {
      "todos": true,
      "agents": true,
      "tools": true,
      "sessionTime": false
    },
    "warnings": {
      "usage": true,
      "memory": true,
      "environment": true,
      "promptCache": false
    }
  },
  "showSeparators": false,
  "pathLevels": 1,
  "maxWidth": null,
  "elementOrder": ["project", "addedDirs", "context", "usage", "promptCache", "memory", "environment", "tools", "agents", "todos", "sessionTime"],
  "gitStatus": {
    "enabled": true,
    "showDirty": true,
    "showAheadBehind": false,
    "showFileStats": false,
    "branchOverflow": "truncate",
    "pushWarningThreshold": 0,
    "pushCriticalThreshold": 0
  },
  "display": {
    "showModel": true,
    "showProject": true,
    "showAddedDirs": true,
    "addedDirsLayout": "inline",
    "showContextBar": true,
    "contextValue": "both",
    "contextWindowSizeOverride": null,
    "showConfigCounts": false,
    "showCost": false,
    "showDuration": false,
    "showSpeed": false,
    "showTokenBreakdown": true,
    "showUsage": false,
    "usageValue": "percent",
    "usageBarEnabled": true,
    "showResetLabel": true,
    "usageCompact": false,
    "showTools": true,
    "showAgents": true,
    "showTodos": true,
    "showSessionName": false,
    "showClaudeCodeVersion": false,
    "showEffortLevel": true,
    "showMemoryUsage": false,
    "showPromptCache": false,
    "promptCacheTtlSeconds": 300,
    "showSessionTokens": true,
    "showOutputStyle": false,
    "showSessionStartDate": false,
    "showLastResponseAt": false,
    "showCompactions": false,
    "mergeGroups": [["context", "usage"]],
    "autocompactBuffer": "enabled",
    "contextWarningThreshold": 70,
    "contextCriticalThreshold": 85,
    "usageThreshold": 0,
    "sevenDayThreshold": 0,
    "environmentThreshold": 0,
    "externalUsagePath": "",
    "externalUsageWritePath": "",
    "externalUsageFreshnessMs": 300000,
    "modelFormat": "full",
    "modelOverride": "",
    "showProvider": false,
    "providerName": "",
    "customLine": "",
    "timeFormat": "relative"
  },
  "colors": {
    "context": "#22D3EE",
    "usage": "brightBlue",
    "warning": "#F59E0B",
    "usageWarning": "brightMagenta",
    "critical": "#F43F5E",
    "model": "#38BDF8",
    "project": "#FBBF24",
    "git": "#C084FC",
    "gitBranch": "#22D3EE",
    "label": "dim",
    "labelTitle": "#38BDF8",
    "labelValue": "#b8eaff",
    "custom": 208,
    "barFilled": "█",
    "barEmpty": "░",
    "contextBands": [],
    "usageBands": []
  }
}
```

### Project/Git Display Examples

These examples show the project and Git fragment from the default second row. Model and context render on the first row by default.

**1 level (default):** `my-project git:(main)`

**2 levels:** `apps/my-project git:(main)`

**3 levels:** `dev/apps/my-project git:(main)`

**With dirty indicator:** `my-project git:(main*)`

**With ahead/behind:** `my-project git:(main ↑2 ↓1)`

**With file stats:** `my-project git:(main* !3 +1 ?2)`
- `!` = modified files, `+` = added/staged, `✘` = deleted, `?` = untracked
- Counts of 0 are omitted for cleaner display

### Troubleshooting

**Config not applying?**
- Check for JSON syntax errors: invalid JSON silently falls back to defaults
- Ensure valid values: `pathLevels` must be 1, 2, or 3; `rowOverflow` must be `truncate` or `wrap`; `maxWidth` must be a positive number
- Delete config and run `/claude-hud-plus:configure` to regenerate

**Git status missing?**
- Verify you're in a git repository
- Check `gitStatus.enabled` is not `false` in config

**Tool/agent/todo info missing?**
- The default four-line layout shows tools, agents, and todos through the `activity` combo row; they only appear when the transcript has activity to show
- If you changed `rows` to standalone `"tools"` / `"agents"` / `"todos"` components, control those standalone rows with `display.showTools`, `display.showAgents`, and `display.showTodos`

**HUD not appearing after setup?**
- Restart Claude Code so it picks up the new statusLine config
- On macOS, fully quit Claude Code and run `claude` again in your terminal

---

## Requirements

- Claude Code v1.0.80+
- macOS/Linux: Node.js 18+ or Bun
- Windows: Node.js 18+

---

## Development

```bash
git clone https://github.com/Dec27-Lee/claude-hud-plus
cd claude-hud-plus
npm ci && npm run build
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

MIT — see [LICENSE](LICENSE)

---

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Dec27-Lee/claude-hud-plus&type=Date)](https://star-history.com/#Dec27-Lee/claude-hud-plus&Date)
