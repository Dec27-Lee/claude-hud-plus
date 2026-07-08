---
description: 配置 HUD 显示选项（布局、语言、预设、显示元素），并保留高级手动配置
allowed-tools: Read, Write, AskUserQuestion, Bash
---

# 配置 Claude HUD Plus

**第一步**：先用 Read 工具读取 `~/.claude/plugins/claude-hud-plus/config.json`（如果存在）。

记录当前配置，并判断配置文件是否存在：

- 不存在：走“新用户配置流程”。
- 已存在：走“更新现有配置流程”。

高级设置例如 `colors.*`、`colors.contextBands`、`colors.usageBands`、`pathLevels`、`display.timeFormat`、`display.usageThreshold`、`display.usageValue`、`display.externalUsagePath`、`display.externalUsageWritePath`、`display.showProvider`、`display.providerName`、`display.showCompactions`、`display.environmentThreshold`、`display.contextWindowSizeOverride`、`display.contextWarningThreshold`、`display.contextCriticalThreshold` 等，保存时必须保留，不要在引导流程里覆盖。

---

## 默认核心显示项

这些能力属于核心 HUD，默认向导不提供关闭入口；高级用户仍可通过手写 `rows` 或 `display.showModel` / `display.showContextBar` 调整：

- 模型名，例如 `[Opus]`
- 上下文进度条，例如 `████░░░░░░ 45%`

---

## 流程 A：新用户配置

当配置文件不存在时，依次询问：

1. 行布局
2. 预设
3. 语言
4. 要关闭的项目
5. 要额外开启的项目
6. 自定义短语

### Q1：行布局

- header: `行布局`
- question: `请选择 HUD 行布局：`
- multiSelect: false
- options:
  - `四行默认（推荐）` — 模型+上下文、项目+Git、会话 Token、活动组合行四行显示
  - `三行核心` — 只显示模型+上下文、项目+Git、会话 Token 三行
  - `单行核心` — 把模型、上下文、项目和 Git 放在一行

保存规则：

- 四行默认：

```json
{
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
  }
}
```

- 三行核心：

```json
{
  "rows": [
    ["model", "contextBar", "contextValue"],
    ["project", "addedDirs", "git"],
    ["sessionTokens"]
  ],
  "rowOverflow": "truncate"
}
```

- 单行核心：

```json
{
  "rows": [["model", "contextBar", "contextValue", "project", "git"]],
  "rowOverflow": "truncate"
}
```

### Q2：预设

- header: `预设`
- question: `请选择一个初始配置：`
- multiSelect: false
- options:
  - `完整（推荐）` — 尽可能显示全部信息
  - `核心` — 显示活动和 Git，减少干扰信息
  - `极简` — 只保留模型和上下文核心信息

预设保存规则：

- 完整：保留 Q1 选择的行布局；启用 Git；如果 `rows` 使用 `activity`，写入默认 `activityLine`（`todos` / `agents` / `tools` 开启，`sessionTime` 关闭；`usage` / `memory` / `environment` 开启，`promptCache` 关闭）；Token 细分使用默认开启值，新用户不要因此显式写入 `display.showTokenBreakdown`。
- 核心：保留 Q1 选择的行布局；启用 Git；如果 `rows` 使用 `activity`，开启 `activityLine.items.todos` / `agents` / `tools` 和 `activityLine.warnings.usage`，关闭 `activityLine.items.sessionTime`、`activityLine.warnings.memory`、`environment`、`promptCache`。
- 极简：覆盖为核心单行 `rows: [["model", "contextBar", "contextValue"]]`，`rowOverflow: "truncate"`；关闭 Git 和 activity 相关显示；不要写入普通 `display` 块，除非用户后续选择了需要写入 `display.*` 的项目。

### Q3：语言

- header: `语言`
- question: `请选择 HUD 标签语言：`
- multiSelect: false
- options:
  - `中文（推荐）` — HUD 标签和状态文字使用中文
  - `英文` — HUD 标签和状态文字使用英文

保存规则：

- 中文：写入 `language: "zh"`。
- 英文：新用户默认不写入 `language`，让插件使用默认英文；只有在更新现有配置且需要覆盖已有中文设置时，才写入 `language: "en"`。

### Q4：关闭项目

- header: `关闭`
- question: `以下项目当前会启用，需要关闭哪些？`
- multiSelect: true
- options: 只展示当前预设中已开启的项目，最多 4 个

可选项映射：

活动类项目需要根据当前布局保存：

- 当前 `rows` 使用 `activity` 时，修改 `activityLine.items.*` 或 `activityLine.warnings.*`。
- 当前 `rows` 直接使用 `tools` / `agents` / `todos` / `usage` / `memory` / `promptCache` / `sessionTime` 独立组件时，修改对应的 `display.*`。
- 如果组合组件和独立组件同时存在，同时修改两处。
- 新用户四行默认使用 `activity`，不要为了 activity 内部开关写入 `display.showTools` / `display.showAgents` / `display.showTodos` / `display.showUsage` / `display.showMemoryUsage` / `display.showPromptCache`。

| 选项 | 配置 |
|---|---|
| 工具活动 | `activityLine.items.tools` / `display.showTools` |
| Agent 状态 | `activityLine.items.agents` / `display.showAgents` |
| 待办进度 | `activityLine.items.todos` / `display.showTodos` |
| 会话时间 | `activityLine.items.sessionTime` / `display.showSessionStartDate` + `display.showLastResponseAt` |
| 使用率限制 | `activityLine.warnings.usage` / `display.showUsage` |
| 记忆/内存 | `activityLine.warnings.memory` / `display.showMemoryUsage` |
| 环境告警 | `activityLine.warnings.environment` |
| 提示缓存倒计时 | `activityLine.warnings.promptCache` / `display.showPromptCache` |
| 项目名称 | `display.showProject` |
| 额外工作目录 | `display.showAddedDirs` |
| Git 状态 | `gitStatus.enabled` |
| 配置计数 | `display.showConfigCounts` |
| Token 细分 | `display.showTokenBreakdown` |
| 输出速度 | `display.showSpeed` |
| 使用率紧凑模式 | `display.usageCompact` |
| 使用率进度条 | `display.usageBarEnabled` |
| 会话 Token | `display.showSessionTokens` |
| 费用 | `display.showCost` |
| Claude Code 版本 | `display.showClaudeCodeVersion` |
| 思考强度 | `display.showEffortLevel` |
| 输出风格 | `display.showOutputStyle` |
| 供应商标签 | `display.showProvider` / `display.providerName` |
| 压缩次数 | `display.showCompactions`（需要 `rows` 包含 `compactions`） |

### Q5：开启项目

- header: `开启`
- question: `以下项目当前未启用，需要额外开启哪些？`
- multiSelect: true
- options: 只展示当前预设中未开启的项目，最多 4 个

映射同 Q4。

如果没有可开启项，提示：`当前预设已启用全部可选项。`

### Q6：自定义短语

- header: `自定义`
- question: `是否在 HUD 中显示一段自定义短语？`
- multiSelect: false
- options:
  - `不显示` — 清空 `display.customLine`
  - `输入短语` — 继续询问短语内容，保存到 `display.customLine`

如果用户选择输入短语，再问：`请输入要显示在 HUD 中的短语：`

---

## 流程 B：更新现有配置

当配置文件已存在时，依次询问：

1. 关闭项目
2. 开启项目
3. Git 显示方式
4. 行布局/重置
5. 语言
6. 自定义短语

### Q1：关闭项目

- header: `关闭`
- question: `当前已启用的项目中，需要关闭哪些？`
- multiSelect: true
- options: 基于当前配置中为 true 的项目生成，最多 4 个

### Q2：开启项目

- header: `开启`
- question: `当前未启用的项目中，需要开启哪些？`
- multiSelect: true
- options: 基于当前配置中为 false 的项目生成，最多 4 个

### Q3：Git 显示

- header: `Git`
- question: `Git 状态应该如何显示？`
- multiSelect: false
- options:
  - `保持当前` — 不修改 Git 设置
  - `基础状态` — 只显示分支和 dirty 标记
  - `详细状态` — 显示分支、dirty、ahead/behind、文件统计
  - `隐藏 Git` — 设置 `gitStatus.enabled: false`

### Q4：行布局/重置

- header: `行布局`
- question: `是否调整行布局或重置为完整配置？`
- multiSelect: false
- options:
  - `保持当前` — 不改 `rows` / `rowOverflow` / `activityLine`
  - `四行默认` — 写入默认四行 `rows`，`rowOverflow: "truncate"`，并写入默认 `activityLine`（提示缓存默认关闭）
  - `单行核心` — 写入单行核心 `rows`，`rowOverflow: "truncate"`；不主动写入 `activityLine`
  - `重置为完整` — 写入四行默认布局、默认 `activityLine`、启用 Git，并恢复常用显示项默认值

### Q5：语言

- header: `语言`
- question: `请选择 HUD 标签语言：`
- multiSelect: false
- options:
  - `保持当前` — 不修改语言
  - `中文` — 设置 `language: "zh"`
  - `英文` — 设置 `language: "en"`

### Q6：自定义短语

- header: `自定义`
- question: `是否修改 HUD 自定义短语？`
- multiSelect: false
- options:
  - `保持当前` — 不修改 `display.customLine`
  - `清空短语` — 设置 `display.customLine: ""`
  - `输入短语` — 继续询问并保存到 `display.customLine`

---

## 保存规则

保存前必须：

1. 保留用户已有的未知字段和高级手动配置。
2. 只修改本次向导涉及的字段。不要写入 `lineLayout`；布局只通过 `rows` 和 `rowOverflow` 表达。新增独立组件（如 `compactions`）时，必须同时保证 `rows` 中包含该组件且对应 `display.show*` 开关启用。
3. 新用户默认不要写普通 `display` 块；只有用户显式选择了需要 `display.*` 的高级/独立组件开关时才写入。上下文窗口上限通过 `display.contextWindowSizeOverride` 保存为正整数或 `null`，只影响 HUD 展示/计算；若同时存在 `CLAUDE_HUD_CONTEXT_WINDOW_SIZE`，环境变量优先。
4. 保持 JSON 缩进为 2 个空格。
5. 写入 `~/.claude/plugins/claude-hud-plus/config.json`。
6. 如果父目录不存在，用 Bash 创建父目录后再写入。

保存前先展示将要写入的 JSON 预览，并用 1-3 条列出本次变更摘要。然后询问：

- header: `确认`
- question: `是否保存这些 HUD 配置变更？`
- multiSelect: false
- options:
  - `保存` — 写入配置文件
  - `取消` — 不写入任何内容

用户取消时回复：`已取消配置，未写入任何文件。`

配置没有变化时回复：`无需保存，当前配置没有变化。`

保存成功后回复：`配置已保存，HUD 会在下一次刷新时生效。`
