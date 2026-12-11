# waitread · 等待时读一句

> AI 在思考，你在读一句。
> While the agent thinks, read one useful line.

**给 AI 用户的一行字**：从入门到进阶的 AI 用法、模型的能力边界、以及 DeepSeek Harness 这类 harness 的具体用法。
AI 出字时出现在输入框上方，回合结束即隐；空闲时完全不出现。

![DSH 里的样子：输入框上方一行灰字](docs/evidence/2026-12-11-dock-placement.png)

> 截图摄于 2026-12-11，内容还是一条旧版速查（新版已把旧速查移出 DSH 轮播），位置即最终形态：输入卡正上方、与卡片左对齐。

## 它解决什么

等 AI 的时候，人其实只有三件事可做：发呆、刷手机、或者想清楚下一步怎么验收。
waitread 把这段时间变成「读一句能用上的话」——不是名言，是能立刻改进行为的判断。例如：

- （入门）算总账、数行数、对日期别直接问模型，让它写一段脚本去跑结果。
- （进阶）结构化输出能约束字段类型，模型仍可能给缺失的信息填一个合规的值——给缺失字段留空值再抽查。
- （高级）别让模型替你担保「没漏边界」，它擅长找出已有错误，却无法证明不存在缺陷。
- （工具）DSH 只查插件索引格式不验作者，装前务必核对确认框里的包名或 Git 提交。

## 一行字长什么样

- 默认 2 分钟换一条（`rotateMs` 可配）；只在回合运行时出现，结束即隐。
- 行尾有个 **⌄**：点开原地展开——这条的英文原文、原文分类与等级、以及你自己的「今日便签」。
- 站在这行字上的内容来自平台语料 + 你自己的两个文件（插件只读）：

```
~/.config/waitread/today.md    # 今日便签：今天要推进的两三件事 + 一句复盘
~/.config/waitread/tips.jsonl  # 自己的 tips，格式同 content/tips.jsonl（id 可省）
```

## 边界：这一行只放 tips

这行字**不做笔记、不做待办、不做广告**。笔记与备注走固定入口：`~/.config/waitread/today.md`（今日便签，⌄ 面板里可见），
你自己的句子放 `~/.config/waitread/tips.jsonl`。想贡献给大家的，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 语料

`content/tips.jsonl`，**703 条**，一行一条，中英双语。其中 **85 条是精选集**（`content/curated.json`）——
通用、可被反驳、中文 ≤34 字、不点名任何厂商；插件默认只轮播这批，其余条目留给 CLI 与贡献参考
（`collection: 'all'` 可放开全部）：

| 维度 | 分布 |
|---|---|
| 长度档 | `S` 一句话 587 · `M` 2–3 句 105 · `L` 小册子一节 11 |
| 主题 | `ai` 325 · `legacy` 214（历史导入）· `dsh` 62 · `vibe` 50 · `craft` 27 · `philosophy` 14 · `booklet` 11 |
| 熟练度 | `level 1` 入门 24 · `level 2` 进阶 32 · `level 3` 高级 23（其余为早期条目，未分层） |

来源与许可见 [NOTICE.md](NOTICE.md)：代码 MIT；语料含社区合集与本仓原创，逐条有 `src`。

## 安装

**DSH 桌面版**（推荐）：设置 → 插件 → 添加插件 → 选本地目录 `adapters/dsh-waitread-tips`；
或填 GitHub URL（发布后）。

**DSH CLI profile**：

```bash
dsh plugin --profile web add "$PWD/adapters/dsh-waitread-tips"
dsh web --dump-config | grep -A3 wait-tips   # 能看到节点即挂载成功
```

**Claude Code**（配置注入，另一个壳）：

```bash
node adapters/claude/install.mjs --dry-run   # 先看会改什么
node adapters/claude/install.mjs
```

**终端旁路**：

```bash
node adapters/cli/waitread.mjs next --elapsed 6000   # 按等待时长取一条
node adapters/cli/waitread.mjs progress             # 读了多少
node adapters/cli/waitread.mjs mute                 # 静音
```

分享进度存 `~/.config/waitread/state.json`，DSH 与 CLI 共用一份，不重复推同一条。

## 结构

```
core/       纯逻辑：取条、冷却、状态（无 I/O，可单测）
content/    语料 + 两本小册子
adapters/   dsh-waitread-tips（插件）/ claude / cli
legacy/     四套旧实现的归档（只读，含历史仓 SHA）
docs/       CONTENT 内容规范 / DESIGN 设计裁决 / HOSTS 宿主矩阵 / RELEASE 发布清单
scripts/    check 闸门 / intake 收稿闸门 / import-legacy 导入
```

## 开发

```bash
npm test                                  # core + host + client 全量测试
node scripts/check.mjs                    # 包身份 + 语料闸门（分类/字数/id/英文/level）
node adapters/dsh-waitread-tips/scripts/build.mjs   # 把 core + content 烤进插件
node scripts/intake.mjs content/_inbox/level-codex.jsonl   # 收稿校验（只读）
```

改完 `core/` 或 `content/` **必须重新 build**，插件是自包含的（`lib/`、`data/` 是拷贝不是软链）。

## 状态与限制

- 在 macOS + DSH 0.2.2-rc.5 上实测；Claude Code / OpenClaw 适配未做端到端回归。
- 插件显示在输入框上方（`conversation.input.dock`），回合结束即消失；L 档（小册子）在 DSH 里不渲染，只有 CLI 取得到。
- locale 尚未接宿主 locale seat：桌面版 `--lang=en-US` 下强制显示中文。
- 不做广告位、不卖展示位置（[docs/SPONSOR.md](docs/SPONSOR.md) 写明边界）。

## 许可

代码 MIT（[LICENSE](LICENSE)）；语料来源与使用边界见 [NOTICE.md](NOTICE.md)。
