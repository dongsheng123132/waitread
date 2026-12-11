# 宿主矩阵与接法

没有钩子的宿主，不硬塞。

## DSH（DeepSeek Harness）

- 位置：输入框下方 `conversation.composer.dock`（list slot，按 order 排）。
- 原理：Host `ctx.on('session/event')` 汇总运行态 → RPC `/wait-tips/state` → Client 每 2 秒取一次。
- 安装：桌面版 **设置 → 插件 → 添加插件**，选 `adapters/dsh-waitread-tips` 目录；或 CLI profile `dsh plugin --profile web add <abs path>`。
- 卸载：设置里禁用即可；`~/.config/waitread/state.json` 可留着（跨宿主共享阅读进度）。

## Claude Code

只有 `spinnerTipsOverride` 一个钩子，属于配置注入而不是插件：

```bash
node adapters/claude/install.mjs --dry-run
node adapters/claude/install.mjs
```

合并而非替换：`excludeDefault: false`，官方 tips 保留。想撤回就把 `~/.claude/settings.json` 里 `spinnerTipsOverride.tips` 里带 ` | ` 的条目删掉。

## Codex CLI / T3Code / Orca / Hermes

这些没有等待态 UI 钩子。用旁路，不劫持：

```bash
# 侧栏终端：进任务前跑，5 秒后给一句然后退出
node adapters/cli/waitread.mjs watch --after 5

# 给 statusline / 自绘 TUI 用：读到 JSON
node adapters/cli/waitread.mjs next --elapsed 42000 --json

# 只想要现成的 Claude 格式
node adapters/cli/waitread.mjs export --format claude
```

## OpenClaw

已有独立插件 `openclaw-waiting-tips`（Telegram/飞书里思考时推一条）。要换成本仓内容，读 `content/tips.jsonl` 即可。

## WorkBuddy

托管平台：装不了本地插件，等待态 UI 也不归用户管。**不做真嵌入**。真要接，只能做成技能包在回答里吐一句，价值低，先不做。
