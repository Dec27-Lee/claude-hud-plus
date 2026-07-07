---
description: 启动 Claude HUD Plus 本地配置控制台
allowed-tools: Bash, Read
---

# 打开 Claude HUD Plus 本地配置控制台

目标：启动或复用 `claude-hud-plus` 本地 UI server，并把访问地址返回给用户。

重要边界：

- 只启动本地服务，不直接修改任何配置文件。
- UI server 默认只监听 `127.0.0.1`。
- 所有写入操作都由页面内 API 在保存前展示 diff 并自动备份。
- 页面中的配置字段来自 UI registry/schema；新增 `rows` 组件或 `display.*` 字段时，必须先确认 registry、预览和文档同步。
- 不切换 CCR/直连，不 kill 进程，不改用户 `CLAUDE.md`、hooks 或 permissions。

## 步骤

1. 确认当前插件包中存在构建产物：

```text
dist/ui/server-entry.js
dist/ui/web/index.html
```

如果缺失，提示用户先更新/重装插件；本命令不要手写生成 `dist/`。

2. 读取状态文件（如果存在）：

```text
~/.claude/plugins/claude-hud-plus/ui-server.json
```

如果状态文件中的 URL 可访问 `/api/health`，直接返回已有 URL。

3. 如果没有可复用服务，使用 Bash 在后台启动：

```bash
node "<插件版本目录>/dist/ui/server-entry.js" > "$CLAUDE_DIR/plugins/claude-hud-plus/ui-server.log" 2>&1 &
```

其中 `<插件版本目录>` 使用与 `/claude-hud-plus:setup` 相同的插件 cache 查找逻辑，选择最新版本目录。

4. 启动后读取 `ui-server.json`，输出：

```text
Claude HUD Plus UI 已启动：
http://127.0.0.1:<port>/?token=...

仅监听本机。所有写入操作都会先展示 diff 并自动备份。
停止方式：关闭对应 node 进程，或重启 Claude Code 后按需重新运行 /claude-hud-plus:ui。
```

## Windows 注意

Windows 下同样使用 Node.js 启动 `dist/ui/server-entry.js`。如果无法后台运行，提示用户在终端执行：

```powershell
node "<插件版本目录>\dist\ui\server-entry.js"
```

然后打开输出的 URL。
