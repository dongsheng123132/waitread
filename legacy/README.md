# legacy/ — 2026 年之前在 Windows 上做的四套「等待提示」，现在都在这一个文件夹里

为什么要合并：它们解决的是同一个问题（AI 干活时人别干等），但分散在三个族目录、三种形态（插件 / 配置注入 / hook），
换台机器就找不到。这里统一归档，内容全部并入 `content/tips.jsonl`，源文件原样保留（含各自的 `.git`，历史没丢）。

| 档案 | 是什么 | 形态 | 现在还能用吗 |
|---|---|---|---|
| [claude-code-spinner-tips](claude-code-spinner-tips) | 118 条中英双语，11 个分类，`tips/*.txt` → `build.sh` → `settings-snippet.json` → `install.sh` | Claude Code 配置注入 | **能用但不建议**：会被 waitread 的 `install.mjs` 覆盖式合并，效果一样且内容更全 |
| [i18n-spinner-tips](i18n-spinner-tips) | 同一套思路的 8 语言版（zh/ja/ko/fr/es/de/pt/ru，各 30 条），是 claude-code 官方仓 fork 里的插件 | Claude Code 插件 | **需 fork 才能装**（它靠 `.claude-plugin/plugin.json` + fork 里的 marketplace）；内容已并入本仓 |
| [openclaw-waiting-tips](openclaw-waiting-tips) | 75 条双语，Telegram / 飞书 / WhatsApp 里 AI 思考时推一条 | OpenClaw 真插件（ClawHub） | **独立可用**，是另一个生态；内容已并入本仓，可换成本仓 corpus |
| [thinking-books](thinking-books) | `thinking-tips.sh` + 5 本小册子（git / python / claude-code / js / shell），带阅读进度，弹小窗 | Claude Code hook | **已死**：`~/.claude/settings.json` 里没有任何 hook 引用它，只是存档 |
| [claude-live-spinner-tips-2026-12-11.json](claude-live-spinner-tips-2026-12-11.json) | 本机 Claude Code 当时实际挂着的 300 条快照（含「删代码…」那句） | 数据快照 | 只读存档；内容已并入本仓 corpus |

## 内容去向

`node scripts/import-legacy.mjs` 从上面四个档案导入，按文本去重、幂等：**222 条里 8 条重复，新增 214 条**，
corpus 从 339 → **553 条**（S 470 / M 72 / L 11）。源文件一行没动。

## 没收进来的

- `~/code/族-tools/claude-code智能提示tips`（23MB）：那是 **claude-code 官方仓的 fork**，只为了装 `i18n-spinner-tips` 这个插件。fork 本体留在原处，插件目录已复制进来。
- `~/code/social-media-launcher/examples/i18n-spinner-tips`：只有几张宣传卡片 HTML，无代码。

## 历史在哪（重要）

两个从独立仓搬进来的目录，`.git` 已剥离（内容变成普通文件，根仓克隆即完整）。
历史没丢，在 GitHub，SHA 与本机搬迁前一致：

| 目录 | 远端 | 搬迁时 HEAD |
|---|---|---|
| `claude-code-spinner-tips/` | https://github.com/dongsheng123132/claude-code-spinner-tips | `8b73528` |
| `openclaw-waiting-tips/` | https://github.com/dongsheng123132/openclaw-waiting-tips | `7fa8bc2` |

要恢复成独立仓：`git clone <上面的 url>`，再把工作树覆盖回去即可。

## 归档纪律

这四个目录**冻结**：不再改动，只读。新功能一律进 `core/` + `adapters/`；要加内容就改 `content/tips.jsonl` 并跑 `scripts/import-legacy.mjs --dry-run` 确认没重复。
