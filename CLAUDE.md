# Claude HUD Plus 工作区说明

## 项目定位

Claude HUD Plus 是基于上游 `claude-hud` 的增强版 Claude Code 状态栏插件。当前分支保持上游核心结构稳定，在此基础上增加 API 路由真实模型显示、长会话诊断和多终端显示稳定性能力。

## 执行原则

- 不要现在大规模搬动 `src/` 上游核心目录。
- 新增 Plus 能力优先放入 `src/plus/`，避免继续堆进 `src/stdin.ts` 或 `src/render/index.ts`。
- 技术 key、命令、环境变量、配置字段保留英文。
- 用户问题、选项、提示、故障排查说明优先中文化。
- `src/` 是源码事实；`dist/` 是构建产物，发布前通过 `npm run build` 生成。
- `tests/` 是正式自动化测试；`research/` 是本地调研资料和历史脚本，不参与发布。

## 常用命令

```bash
npm ci
npm run build
npm test
npm pack
```

快速状态栏冒烟测试：

```bash
echo '{"model":{"display_name":"Opus"},"context_window":{"current_usage":{"input_tokens":45000},"context_window_size":200000}}' | node dist/index.js
```

## 关键目录

```text
src/                 TypeScript 源码
src/plus/            Plus 专属增强能力
src/ui/              本地配置控制台服务端、schema 和前端源码
dist/                构建产物
commands/            Claude Code slash command 提示词
tests/               正式自动化测试
research/            本地调研资料、历史验证脚本和对话材料
.claude-plugin/      插件自身元数据（仅保留 plugin.json；统一 marketplace 在 E:\Develop_E\claude-plugins-vault\.claude-plugin\marketplace.json）
```

## Plus 能力边界

当前 Plus 能力包括：

- `src/plus/router-model.ts`：读取路由层写入的真实模型状态。
- `src/plus/context-window-override.ts`：按 `display.contextWindowSizeOverride` 或优先级更高的 `CLAUDE_HUD_CONTEXT_WINDOW_SIZE` 覆盖 HUD 展示用上下文窗口。

后续新增路由、宽度策略、长会话诊断能力时，应优先放入 `src/plus/` 或独立模块，并补对应测试。

## 插件命令

- `/claude-hud-plus:setup`：配置 statusLine。
- `/claude-hud-plus:configure`：配置 HUD 显示选项。
- `/claude-hud-plus:ui`：启动本地配置控制台。

配置文件路径：`~/.claude/plugins/claude-hud-plus/config.json`。

## 配置 UI 维护规则

- 新增或修改 `HudRowItem` 时，必须同步更新 UI row item registry、配置页面、预览测试、configure command 文案和 README 示例。
- 新增或修改 `display.*`、`activityLine.*`、`gitStatus.*`、`colors.*` 时，必须同步更新 UI schema、表单分组、原始 JSON 校验和相关测试。
- 不允许在 UI 页面组件里散落硬编码配置字段；配置字段必须来自 `src/ui/schema` 或 registry。
- UI 保存配置必须保留未知字段，必须先生成备份和 diff。
- 修改 `commands/setup.md`、`commands/configure.md` 或 `commands/ui.md` 时，要确认指令中心的 registry 和默认恢复逻辑仍然正确。
- UI server 只能默认监听 `127.0.0.1`，不得默认开放局域网访问。
- 涉及 `settings.json`、CCR patch、commands 覆写的操作必须在 UI 中二次确认。

新增组件 checklist：

```text
1. 更新 config 类型和默认值。
2. 更新渲染器。
3. 更新 UI registry/schema。
4. 更新配置页面表单。
5. 更新 HUD 预览样例。
6. 更新 configure/setup/ui command 文案。
7. 更新 README 或 research 示例。
8. 增加测试。
```

## 上游同步

本仓库应先完整同步官方 `claude-hud` 最新代码作为基线，再叠加 Plus 修改。不要按文件零散挑选上游代码落库。
