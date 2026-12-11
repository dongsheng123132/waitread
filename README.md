# waitread · 等待时读一句

> AI 在思考，你在读一句。
> While the agent thinks, read one useful line.

等待不是空白。它是唯一不需要你输出、只需要你输入的时间。

waitread 是一个**等待态微阅读引擎**：AI 干活时，在你正在看的地方出现一句工程格言 / 一条 vibe coding 规矩 / 一句 AI 哲学；出字即隐，空闲时完全不出现。内容分三档，从一句话到小册子一节，按时长升级。

## 它是什么 / 不是什么

- **是**：一个内容内核（`core/` + `content/`）+ 多个平台的薄外壳（`adapters/`）。
- **不是**：语录数组、阅读器 App、弹窗广告位。
- **不做**：为没有钩子的宿主做 PTY 劫持注入。宁可旁路，不碰别人的进程。

## 现状（2026-12-11）

| 宿主 | 接法 | 状态 |
|---|---|---|
| **DSH**（DeepSeek Harness） | Cordis 插件：Host 监听 session 事件 → RPC；Client 渲染在 `conversation.composer.dock` | 已装进 desktop profile（`link:` + 插件管理器 `application: applied`，即宿主经 HMR 热挂载）；Host 逻辑假 ctx 端到端验过 + 17 条回归测试全绿；**已运行验收（2026-12-11 16:31 截图确认）**：`/wait-tips/state` 路由已挂（401 与 `/api` 同档）、`state.json` 稳定累加；界面显示在**输入框下方状态栏**（与 turn/token 统计同一行），中文标签「等待中 · 读一句」 |
| **Claude Code** | `spinnerTipsOverride` 配置注入（这是它唯一的钩子） | 已可用：`node adapters/claude/install.mjs` |
| **Codex CLI / T3Code / Orca / Hermes** | 无等待态钩子 → 旁路：`waitread watch` 放侧栏终端 / `waitread next` 给 statusline | 已可用（CLI） |
| **OpenClaw** | 已有独立插件 `openclaw-waiting-tips`，可共用本仓 corpus | 另一个仓 |
| **豆包 WorkBuddy** | 托管平台，装不了本地插件、等待态 UI 不归用户管 | **放弃真嵌入**（最多出技能包） |

## 快速开始

```bash
# 1) DSH 插件：在本仓装（桌面版：设置 → 插件 → 添加插件 → 选 adapters/dsh-wait-tips）
dsh plugin --profile web add "$PWD/adapters/dsh-wait-tips"

# 2) Claude Code：把 S 档合进 ~/.claude/settings.json（保留原有 tips）
node adapters/claude/install.mjs --dry-run   # 先看数字
node adapters/claude/install.mjs

# 3) 任意终端：侧栏里跑
node adapters/cli/waitread.mjs watch --after 5
node adapters/cli/waitread.mjs progress
```

## 等待态 UX 规则（写死的）

| 等待时长 | 显示 |
|---|---|
| 0–5 秒 | 什么都不显示（闪一下会被当成故障） |
| 5–30 秒 | 一句话（S） |
| 30 秒–3 分 | 三行读法（M） |
| 3 分以上 | 小册子一节（L，CLI/长文宿主） |

- 一轮只给一条；同一轮内不轮播、不换台。
- 出字即隐；报错、等待审批、窗口太窄时静默。
- 只读，不抢焦点、不弹窗、不动光标。
- 一键关：`~/.config/waitread/state.json` 的 `muted`，或 `waitread mute`。

## 目录

```
core/                 纯逻辑：分档、选条、冷却（零依赖、可单测）
content/tips.jsonl    624 条（S 529 / M 84 / L 11），中英双语，含 39 条 DSH 专属
content/booklets/     两本小册子：vibe coding 六条规矩 / AI 协作五种失败
legacy/               2026 之前在 Windows 做的四套旧版（归档，只读），见 legacy/README.md
adapters/dsh-wait-tips/   DSH 插件（Host RPC + Client 渲染）
adapters/claude/      Claude Code 配置注入
adapters/cli/         waitread CLI（旁路宿主用）
docs/                 设计裁决、宿主矩阵、内容规范、赞助位规则
```

## 内容

`content/tips.jsonl` 是唯一真相源；旧版四套档案的内容已用 `scripts/import-legacy.mjs` 合并进来（幂等）。

一条内容 = `id`（文本哈希）+ `tier`（S/M/L）+ `cat` + `zh` + `en` + 可选 `booklet/order`。规范见 [docs/CONTENT.md](docs/CONTENT.md)。

## 设计裁决

八条产品裁决（定位、内容模型、UX 门槛、宿主矩阵、MVP、命名、赞助位、禁区）见 [docs/DESIGN.md](docs/DESIGN.md)。

## 许可

MIT。内容库同样 MIT，欢迎 PR 加条目——一条一句，别写成文章。
