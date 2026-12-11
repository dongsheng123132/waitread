# 发布清单（v0.2.0）

## 0. 现在就能发吗

代码与闸门已就绪；**只剩一个决策**：语料里有 438 条来自社区流传的 spinner 提示词合集（见 [NOTICE.md](../NOTICE.md)）。
公开发布前二选一：

- **A（快）**：带 NOTICE 直接发，`src` 字段保留，作者要求时可按 `src` 剔除。← **2026-12-11 用户选定 A**
- **B（稳）**：只发原创 + codex/agy 新写的条目（约 190 条），社区条目留在 `legacy/` 不随包发。

默认建议 **A**：这是一行字的观点集合，不是代码，且每条都留了 `src`；但商业发行前应按 `src` 复核。

## 1. 发布前自检（每次都要跑）

```bash
cd ~/code/族-plugins/waitread
npm test                 # core + host + client
node scripts/check.mjs   # 包身份 / 语料闸门
node adapters/dsh-waitread-tips/scripts/build.mjs   # 把 core+content 烤进插件
```

## 2. 建仓并推

```bash
cd ~/code/族-plugins/waitread
git init -q                                    # 已是仓库则跳过
gh repo create waitread --public --source . --remote origin --push
```

推完检查：

```bash
gh repo view --web
gh api repos/<owner>/waitread --jq '.license.spdx_id,.size'
```

## 2.5 插件索引（让「发现」页能收到）

仓库根 `plugin-index.json` 是 DSH 官方实验市场（Discover）的索引格式 1：用户把它当索引源 URL 加进去
（`https://raw.githubusercontent.com/<owner>/waitread/master/plugin-index.json`）就能在「发现」里看到并安装。

格式要点（以 `@deepseek-ai/dsh-plugin-market-index` 校验器为准）：`format: 1`、`plugins[].versions[].source`
用 `git` + 40 位 commit + `path`，或 `npm` + 版本号；`versions` 按 SemVer 降序；`engines.dsh` 写宿主兼容区间。
每次发版都要把 `plugin-index.json` 里的 `version` / `commit` / `publishTimestamp` 更新为新提交。

## 3. 从 GitHub 装一遍（验证发布物可用）

```bash
dsh plugin --profile web add github:<owner>/waitread/adapters/dsh-waitread-tips
dsh web --dump-config | grep -A3 wait-tips    # 能看到节点 = 挂载成功
dsh plugin --profile web remove dsh-waitread-tips # 验完清理
```

桌面版（desktop profile）只能通过「设置 → 插件 → 添加插件 → 选本地目录 / GitHub URL」安装，
CLI 会被拒绝（`profile "desktop" is managed exclusively by the Electron application`）。

## 4. 发版说明（GitHub Release）

标题：`waitread v0.2.0 — 等待时读一句（AI 用法版）`
正文要点：
- 624+ 条中英双语 tips，分 1/2/3 级（入门/进阶/高级），覆盖 AI 协作、模型边界、DSH 用法
- DSH 插件渲染在输入框上方，回合结束即隐；CLI / Claude Code adapter 同步可用
- 修：计时口径（流式回合永远不出字）、RPC 路由注册（webServer 注入）、dock 对齐、中文标签

## 5. 已知限制（写进 release 正文，别藏）

- 只在 macOS + DSH 0.2.2-rc.5 实测；Claude Code / OpenClaw 适配未做端到端回归。
- L 档（小册子）在 DSH 里不渲染，只有 CLI 能取到。
- locale 仍走 `navigator`，未接宿主 locale seat；桌面版 `--lang=en-US` 下强制中文。
