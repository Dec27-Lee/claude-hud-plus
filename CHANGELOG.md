# 更新日志

本文件记录 Claude HUD Plus 的重要变更。

## [0.3.1] - 2026-07-07

### 已变更

- 模型徽章默认展示 Claude Code stdin 中的 effort 思考强度，格式为 `[模型 ✶ high]`，可通过 `display.showEffortLevel` 关闭。

### 已测试

- 完整通过 `npm test`：661 项测试，660 项通过，1 项按平台跳过。
- 通过 CLI 冒烟验证：stdin `effort.level = high` 时输出 `[gpt-5.5[1m] ✶ high]`。

## [0.3.0] - 2026-07-07

### 已新增

- 同步上游 v0.2.0 及之后的关键能力：`CLAUDE_HUD_DISABLE` 会话级禁用、显式 opt-in 的 `--extra-cmd`、供应商标签显示、压缩次数组件和外部使用率快照读写。
- 新增 `display.showProvider` / `display.providerName`，可将 Bedrock、Vertex、Enterprise、CCR provider 或自定义供应商标签显示在模型名前。
- 新增 `compactions` row item 与 `display.showCompactions`，可显示当前 transcript 中 compact boundary 的累计次数。
- 新增 `display.externalUsageWritePath`，可把 Claude Code stdin 中的 `rate_limits` 写为私有本地 JSON 快照，供其他终端或侧车进程读取。

### 已变更

- `display.externalUsagePath` 现在只接受绝对路径；当 stdin 只包含 5 小时窗口时，可从外部新鲜快照补齐 7 天窗口和 `balance_label`。
- `--extra-cmd` 默认不再执行，必须先设置 `CLAUDE_HUD_ALLOW_EXTRA_CMD=1` 才会解析并运行。
- Opus 4.5 及后续 Opus 4.x 价格估算改用上游新价格规则。
- 输出速度在 `output_tokens` 缺失或持续为 `0` 时，会按 transcript 文件增长量估算回退速度。
- 配置缓存、transcript 缓存、速度缓存和版本缓存改用尽力私有权限写入。
- 插件安装入口切换到统一插件市场 `Dec27-Lee/claude-plugins-vault`；本仓库只保留 `.claude-plugin/plugin.json`。

### 已修复

- 修复外部使用率相对路径可能被误读的问题，降低读取非预期工作区文件的风险。
- 修复外部使用率写出覆盖同名 sidecar 文件时丢失 `balance_label`、单窗口用量和扩展字段的问题。
- 修复 activity 组合行开启 usage / memory 告警时，主流程未采集对应数据导致默认四行布局不显示告警的问题。
- 修复 provider 标签在终端输出前未清理 ANSI/OSC/bidi 控制字符的问题。
- 修复 transcript 尾部半行 JSONL 被缓存后可能永久错过 compact boundary 的问题，同时保留历史坏行场景下的增量缓存。
- 修复 Windows 测试中依赖 POSIX 文件权限位导致的跨平台失败。
- 修复上游同步后 Git rename 测试在 Windows 无 `mkdir` 可执行文件时失败的问题。

### 已测试

- 完整通过 `npm test`：657 项测试，656 项通过，1 项按平台跳过。
- 新增/更新 extra-cmd、外部使用率、禁用开关、使用率合并、Opus 4.5 估价、provider、compactions、activity 告警、transcript cache、UI 预览和 Windows Git rename 回归测试。
- `npm pack --dry-run --json` 确认包内包含 `.claude-plugin/plugin.json`，不再包含 `.claude-plugin/marketplace.json`。

## [0.2.5] - 2026-06-10

### 已修复

- 修复 Windows 长会话中 statusLine 偶发停在 `[claude-hud-plus] Initializing...` 后无法恢复的问题；PowerShell wrapper 不再预读 stdin 后二次管道转发，而是让 Node 直接继承 Claude Code 的原始 stdin。
- 放宽 stdin 读取时序并增加总超时保护，避免首字节短暂迟到或 JSON 分块 idle 间隔导致误判为无输入。
- 将 transcript cache 升级为 append 场景下的增量解析，避免长会话每次刷新都全量重扫 JSONL transcript，降低 statusLine 被取消或卡住的概率。

### 已测试

- 新增 stdin 延迟首字节、分块 idle 和 transcript append 增量缓存回归测试。

## [0.2.4] - 2026-05-22

### 已变更

- 工作区全局操作区新增“恢复配置”按钮，可将页面草稿恢复为当前已保存配置；保存成功提示改为右下角气泡，不再占用页面顶部空间。
- 行布局中的组件卡片现在与组件库一致，同时显示中文名称和配置文件中的原始组件名，便于和 `rows` 配置对应。

### 已修复

- 修复 Windows / Claude Code 终端拉宽后，“活动组合行”的自动模式仍按旧窄宽度显示缩略内容的问题；宽度探测现在优先使用 RawUI / Console 的实时窗口宽度，再回退到 `COLUMNS`。
- 修复本地 UI 诊断中的终端宽度说明，使其与新的实时宽度探测优先级一致。

## [0.2.3] - 2026-05-21

### 已新增

- 本地配置控制台新增全局深色 / 明亮模式切换，并让 HUD 终端预览同步模拟对应终端主题下的 ANSI 颜色效果。
- 布局编辑器新增主工作区切换：顶部实时预览保持共享，下方可在“组件配置”和“颜色配置”之间切换；保存配置统一收敛为工作区切换栏右侧的全局按钮。
- 颜色配置新增组件化控制台视图：按全局语义色和 Model、Project、Git、Context、Usage / Memory、Prompt Cache、Custom 等组件分组展示，支持搜索和只看当前选中组件。
- Context / Usage 分段色带新增全局弹窗行编辑器，可通过添加、删除分段行配置百分比阈值和颜色，不再要求用户手写 JSON。
- 配置控制台右上角新增 GitHub 仓库入口。

### 已变更

- 颜色语义拆分为“标签标题色”和“标签数值色”，旧 `colors.label` 继续作为兼容回退；模型、项目、Git、上下文、用量、自定义文本等组件色在组件详情和颜色配置页同步展示。
- 进度条字符和分段色带按组件归属展示：Context 相关分段归入 Context，Usage / Memory 相关分段归入 Usage / Memory。
- 更新日志和使用手册页面移除重复标题、顶部卡片导航和复制页面操作，文档树与正文顶部对齐。
- 颜色选择器统一将色块预览放在色值输入框左侧，并压缩颜色配置项布局，减少无效说明和技术字段噪音。

### 已修复

- 修复颜色分段弹窗被布局编辑器预览区遮挡的问题；弹窗现在通过全局 Portal 挂载到页面根部。
- 修复明亮模式下部分深色主按钮文字对比度不足的问题。

## [0.2.2] - 2026-05-20

### 已变更

- 项目名组件不再输出 OSC 8 `file://` 终端超链接，彻底移除 macOS 终端中鼠标悬浮项目名时出现的路径气泡提示。

### 已修复

- 保留行截断时自动关闭未完成 OSC 8 链接的保护逻辑，用于 Git 分支或额外目录等仍可能带链接的内容，避免截断后留下异常 hover 区域。
- 更新回归测试，明确项目名组件不应产生终端 hover tooltip 链接。

## [0.2.1] - 2026-05-20

### 已修复

- 修复 macOS 终端中项目名组件悬浮气泡可能残留的问题：当项目名 OSC 8 文件超链接被终端宽度截断时，渲染器会主动补齐超链接关闭序列，避免后续区域继续被判定为链接。
- 增加回归测试，覆盖项目名链接在行截断后仍必须成对关闭的场景。

## [0.2.0] - 2026-05-20

### 已新增

- 新增 `/claude-hud-plus:ui` 本地配置控制台，可在浏览器中编辑 HUD 布局、预览效果、查看文档、管理备份并进行诊断排查。
- 新增拖拽式布局编辑器：顶部固定真实 HUD 预览，下方按组件库、行布局、组件详情组织配置流程；组件库保留原始英文组件名，便于和 `rows` JSON 对应。
- 新增使用手册和更新日志页面，直接读取仓库 `README.md` 与 `CHANGELOG.md`，支持 Markdown 表格、图片、目录和全局搜索跳转。
- 新增业务化诊断中心，按“实际检测结果”和“用户遇到的现象”分开展示，并提供 statusLine、配置、渲染、终端宽度和 CCR 的分步排查。
- 新增 UI 配置服务、预览服务、备份恢复、命令恢复、维护者检查和本地 token 鉴权接口。

### 已变更

- 配置 UI 改为围绕 `rows` 行布局编辑：普通组件是否显示由行布局决定，不再把旧 `display.show*` 开关暴露成容易误解的组件详情。
- 活动组合行的子模块配置改为分组展示；关闭某个子模块后自动隐藏对应配置项。
- HUD 预览复用真实渲染逻辑并保留 ANSI 颜色，宽度优先跟随预览容器；`maxWidth` 有正数时才作为固定宽度。
- README 和命令说明补充本地配置控制台、安全边界、动态宽度和 `modelOverride` 使用说明。
- GitHub 发布流程使用中文 Release 说明，不再把英文草稿作为用户可见发布文案。

### 已修复

- 移除 `forceMaxWidth` 配置语义；`maxWidth` 为空、缺失、`0` 或非法值时统一使用动态终端宽度。
- 改进 Windows / VS Code 终端下的 statusLine wrapper 宽度探测，优先读取 `CLAUDE_HUD_TERMINAL_WIDTH`、`COLUMNS`、RawUI 和 Console 多来源宽度。
- 修复本地 UI 文案噪音：移除无效标题备注、临时搜索调试面板和普通页面中过多的内部配置路径展示。
- 修复文档页面 Markdown 渲染不足导致表格和 HTML 图片显示异常的问题。

## [0.1.3] - 2026-05-19

### 已新增

- 新增 `activity` 组合行组件，默认第四行可在一行内展示待办、Agent、工具活动，以及使用率、内存和环境等活动告警；提示缓存倒计时保留为可选开关。
- 新增顶层 `activityLine` 配置，用于控制活动行模式、宽度阈值、工具名显示方式，以及 `items` / `warnings` 的 true/false 开关。

### 已变更

- 默认四行布局的第四行从独立 `tools` / `agents` / `todos` 组件改为 `activity` 组合组件，过长时可自动降级为摘要。
- `display.showTools` / `display.showAgents` / `display.showTodos` 仅控制独立 row item，不再影响 `activity` 组合组件；活动行内部统一由 `activityLine.items.*` 控制。
- `/claude-hud-plus:setup` 和 `/claude-hud-plus:configure` 的默认配置示例改为 `activityLine`，新用户默认不再写入普通 `display` 块。

### 已修复

- 修复 rows 布局中 Agent 状态可能把一个配置行拆成多行的问题。
- 修复活动行内 MCP 工具名过长的问题，默认缩短常见 MCP 工具名。
- 修复 CCR 会话模型状态空闲变旧后误显示 setup 提示的问题；真实缺模型状态时改为显示 `model missing...`。

## [0.1.2] - 2026-05-19

### 已修复

- Windows + PowerShell 的 `/claude-hud-plus:setup` 会写入 `statusline.ps1` 包装脚本，带有受保护的宽度兜底和修正后的版本目录匹配规则。
- 增加 Windows PowerShell 5.1 写入 `settings.json` 时避免 UTF-8 BOM 的说明。
- 中文化用户可见的命令提示词、插件元数据、治理文档和 GitHub 模板。

### 已变更

- 移除 `docs/upstream/CLAUDE.README.md` 上游说明归档，避免和 Plus 当前用户文档混淆；上游同步原则保留在 `CLAUDE.md`。
- 同步更新 README、slash command 说明和安装后配置示例，使文档以当前 `rows` 布局、动态终端宽度和会话级 CCR 模型状态为准。

### 已新增

- 新增 `rows` / `rowOverflow` 行布局配置，默认渲染模型+上下文、项目/额外工作目录+Git、会话 Token、工具/Agent/待办四行 HUD，并采用 Plus 默认色盘。
- Plus 路由模型读取：自动对比 Claude Code 当前请求地址与 CCR 配置 `HOST` / `PORT`，确认匹配后读取当前会话级 `ccr-model.json`；首轮请求前显示 `Routing...` 占位，已有 Token 活动后仍缺状态文件时显示 setup 提示。
- Plus 上下文窗口覆盖：支持通过 `CLAUDE_HUD_CONTEXT_WINDOW_SIZE` 覆盖展示用上下文窗口大小并重算百分比。
- 兼容 `colors.contextBands` / `colors.usageBands` 色带配置，可按百分比分段控制上下文和使用率进度条颜色。
- `scripts/patch-ccr-session-model.cjs`，用于在 setup 用户确认后备份并修补 CCR，使其写入会话级真实模型状态。
- `src/plus/` 模块边界，用于放置 Plus 专属增强能力。

## [0.1.0] - 2026-05-14

### 已新增

- 基于官方 Claude HUD 最新代码建立 Claude HUD Plus 基线。
- 项目名、插件名、命令名和配置路径统一为 `claude-hud-plus`。
- 中文 README、中文 slash command 提示词和 Plus 工作区说明。

## 上游历史

以下条目来自官方 Claude HUD 上游历史，用于保留来源和演进背景。这里可能出现 `lineLayout` 等上游旧配置名；它们不是 Claude HUD Plus 当前推荐配置，当前 Plus 布局以 `rows` / `rowOverflow` 为准。

## [0.0.12] - 2026-04-04

### 已新增

- 中文（`zh`）HUD 标签作为显式启用选项，同时保持英文为默认语言。
- `/claude-hud:configure` 中加入语言选择，用户无需手动编辑 JSON 即可选择英文或中文。
- 通过 `display.showCost` 显示离线估算的会话费用，仅基于本地 transcript token 用量计算。
- 会话 token 总量、输出风格显示、git push 数量阈值着色、可配置模型徽章格式和自定义模型覆盖。
- Git 文件 diff 渲染，支持逐文件和总行数变化，并在支持时使用可点击的 OSC 8 文件链接。

### 已变更

- 使用率显示只依赖 Claude Code 官方 stdin 的 `rate_limits` 字段。后台 OAuth 使用率轮询、相关缓存/锁行为和基于凭据推断的订阅计划标签已移除。
- setup 和 configure 流程更适合简单上手：Windows setup 优先提示 Node.js，GitHub star 提示增加 `gh` 兼容说明，configure 将语言作为一等引导选项。
- 插件检测、配置缓存和基于 transcript 的活动/会话元数据更加稳健，并补充测试覆盖。

### 已修复

- 稳定 Claude Code 版本缓存，兼容解析后的二进制路径和 mtime，修复 Node 20 CI 失败。
- 停止仅通过环境变量猜测认证模式。
- 保留 `TodoWrite` 的任务 ID，识别 transcript 中记录为 `Agent` 的代理，并改善窄终端换行，包括 OSC 超链接宽度处理。
- 改善 macOS 内存报告、配置缓存失效，以及终端宽度不可用时的兜底渲染。
- 澄清官方使用率数据行为，并隐藏 Bedrock/未知定价场景，避免显示误导性估算。

## [0.0.10] - 2026-03-23

### 已新增

- 可配置 HUD 颜色覆盖，支持命名预设、256 色索引和十六进制颜色。
- `display.customLine` 支持在 HUD 中显示短自定义短语。
- 新增显式启用的显示开关：会话名称、组合上下文模式（`display.contextValue: "both"`）、Claude Code 版本和展开布局中的近似系统 RAM 使用。

### 已变更

- setup 和插件检测更好地处理 `CLAUDE_CONFIG_DIR`、Windows shell 引号，以及 Bun `--env-file` 安装时避免继承项目环境文件。
- 使用率显示优先使用 Claude Code stdin 的 `rate_limits` 数据；不可用时仍回退到既有 OAuth/cache 路径，并更清晰地展示仅周额度/免费用户使用率。
- 上下文百分比和 token 显示遵循 Claude Code 报告的上下文窗口大小，包括较新的 1M 上下文会话；较低兜底 autocompact 估算更接近 `/context`。
- 使用率文本会在同步中保留最近一次成功值，在适用时显示 7 天重置倒计时，并说明标准代理环境变量是路由 Anthropic 流量的受支持方式。
- 进度条和展开布局输出更好地适配窄终端宽度。

### 已修复

- setup 在之前需要重启 Claude Code 才显示 HUD 的会话中更加可靠，安装后插件命令发现不再因 unknown-skill 错误失败。
- 使用率处理在 OAuth token 刷新、代理隧道、显式 TLS 覆盖、零字节锁文件、陈旧缓存恢复和 rate-limit 边界场景下更稳健。
- 多账号和多插件版本安装场景下，账号级凭据查找和插件选择更可靠。
- 展开布局渲染会正确保留速度、时长、额外标签和仅周额度使用率输出。
- 工具执行不再把终端滚动到顶部，transcript 重解析也会避免在大型历史中反复缓存部分解析结果。

## [0.0.9] - 2026-03-05

### 已变更

- 通过 `CLAUDE_HUD_USAGE_TIMEOUT_MS` 增加 Usage API 超时覆盖，默认值改为 15 秒。

### 已修复

- setup 说明现在会为 `win32 + bash` 环境生成 shell 安全的 Windows 命令。
- 当 `model.display_name` 缺失时，Bedrock 启动模型标签会规范化已知模型 ID。
- 改善代理和 OAuth token 刷新边界场景下的 Usage API 可靠性。
- 渲染输出保留普通空格而不是不换行空格，避免启动时出现垂直状态栏渲染问题。

## [0.0.8] - 2026-03-03

### 已新增

- 状态栏会话名称显示。
- `display.contextValue: "remaining"` 模式，用于显示剩余上下文百分比。
- 针对 `CLAUDE_CONFIG_DIR` 路径处理、keychain service 解析兜底顺序和配置计数重叠边界的回归测试。

### 已变更

- 优先使用订阅计划标签，而不是通过 API 环境变量检测账号类型。
- 当重置窗口达到 24 小时或更长时，使用率重置时间格式切换为天。

### 已修复

- HUD 配置查找、使用率缓存、速度缓存和旧凭据文件路径支持 `CLAUDE_CONFIG_DIR`。
- 改善多 profile 场景下的 macOS Keychain 凭据查找。
- 修复配置计数重叠检测。
- 防止 HUD 行在窄终端中消失。
- 安全处理对象形式的旧布局值迁移。
- 防止当前目录为 home 时重复计算用户级和项目级 `CLAUDE.md`。

## [0.0.7] - 2026-02-06

### 已变更

- 重新设计默认布局：用干净的 2 行显示替代之前的多行默认布局。
- 模型括号移动到项目行。
- 上下文和使用率进度条合并到同一行，并用 `│` 分隔。
- 缩短标签：`Context Window` → `Context`，`Usage Limits` → `Usage`。
- 所有可选能力默认隐藏：tools、agents、todos、duration、config counts。
- 增加 Bedrock provider 检测、输出速度显示、Token 上下文显示选项和 7 天使用率阈值配置。

### 已新增

- setup 引导在完成前提供可选功能选择。
- 新增 `display.showSpeed` 配置项，用于显示输出 token 速度。

### 已修复

- 在使用率显示中展示 API 失败原因。
- 支持 transcript 中的任务待办更新。
- 紧凑模式下保持 HUD 为单行。
- setup 检测中使用平台上下文而不是 `uname`。

## [0.0.6] - 2026-01-14

### 已新增

- 展开式多行布局模式，将拥挤的会话行拆成语义化行。
- 新配置项：`lineLayout`、`showSeparators`、`display.usageThreshold`、`display.environmentThreshold`。

### 已变更

- 新安装默认使用 `expanded` 布局。
- 阈值逻辑使用 `max(5h, 7d)`，避免高 7 天使用率被隐藏。

### 已修复

- setup 命令中的幽灵安装检测和清理。

### 迁移

- 旧配置 `layout: "default"` 自动迁移到 `lineLayout: "compact"`。
- 旧配置 `layout: "separators"` 自动迁移到 `lineLayout: "compact"` + `showSeparators: true`。

## [0.0.5] - 2026-01-14

### 已新增

- 原生上下文百分比支持，适用于 Claude Code v2.1.6+。
- `display.autocompactBuffer` 配置项。
- Linux 插件安装时的 EXDEV 跨设备错误检测。

### 已变更

- 上下文百分比改用百分比形式的 buffer，而不是硬编码 45k token。
- 移除自动 PR review workflow。

### 已修复

- Git 状态中将 `--no-optional-locks` 移到正确的全局 git option 位置。
- 防止 git 操作期间出现陈旧的 `index.lock` 文件。
- 从计数中排除禁用的 MCP server。
- 从 Usage API cache 读取时重新转换 Date 对象。

### 致谢

- 来自上游 PR 的想法帮助形成了 autocompact 方案。

### 依赖

- 升级 `@types/node`。

## [0.0.4] - 2026-01-07

### 已新增

- 通过 `~/.claude/plugins/claude-hud/config.json` 提供配置系统。
- 交互式 `/claude-hud:configure` 配置命令。
- 使用率 API 集成，显示 5 小时/7 天 rate limit。
- Git 状态、可配置路径层级、布局选项和 HUD 元素显示开关。

### 已修复

- Git 状态间距。
- 根路径渲染为空时显示 `/`。
- Windows 路径规范化。

### 致谢

- 配置系统、布局、路径层级和 git 开关来自上游贡献。

## [0.0.3] - 2025-01-06

### 已新增

- 在会话行显示 git 分支名称。
- 在会话行显示项目文件夹名称。
- setup 命令中增加动态平台和运行时检测。

### 已变更

- 移除高上下文使用率时冗余的 COMPACT 警告。

### 已修复

- 跳过 fork PR 的自动 review，避免 CI 失败。

### 依赖

- 升级 `@types/node`。

## [0.0.2] - 2025-01-04

### 安全

- 增加 CI workflow，在合并后构建 `dist/`，关闭 PR 中通过编译产物注入恶意代码的攻击面。
- 从 git 跟踪中移除 `dist/`，PR 只包含源码，由 CI 处理编译。

### 已修复

- 为上下文百分比计算增加 45k token autocompact buffer，使输出更准确地匹配 `/context`。
- 修复 package-lock.json 的 CI 缓存。
- GitHub Actions 代码 review 使用 Opus 4.5。

### 已变更

- setup 命令自动检测已安装插件版本，无需手动更新路径。
- setup 配置成功后提示可选 GitHub star。
- 移除 husky pre-commit hook，CI 处理 `dist/` 编译。

### 依赖

- 升级 `c8`。

## [0.0.1] - 2025-01-04

Claude HUD 作为 Claude Code statusline 插件的初始版本。

### 功能

- 实时上下文使用率监控和彩色进度条。
- 活跃工具追踪和完成计数。
- 运行中的 Agent 状态和耗时。
- 待办进度显示。
- 来自 Claude Code stdin 的原生 token 数据。
- 解析 transcript 以获取工具、Agent 和待办活动。
