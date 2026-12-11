# 写新语料的任务书（codex / agy 共用）

仓库：本目录所在仓（waitread）。语料：`content/tips.jsonl`（553 条，一行一个 JSON）。
规范：`docs/CONTENT.md`。DSH 权威资料：`~/.dsh/profiles/node_modules/@deepseek-ai/dsh/docs/*.zh.md`（只看 .zh.md）。

## 产出

每人写一个文件，一行一个 JSON，**不要写 `id` 字段**（我按 `sha1(zh)` 前 12 位统一生成）：

```json
{"tier":"S","cat":"dsh","zh":"一句话，≤40 字","en":"One sentence, ≤95 chars","src":"codex"}
```

- `tier`：`S` = 一句话（zh ≤40 字）；`M` = 2–3 句短读（zh 60–120 字，**必须是 2–3 句**，禁止把一句话塞进 M）。
- `cat`：`dsh`（DSH 自身用法）/ `craft`（工程工艺）/ `vibe`（AI 协作）/ `ai`（AI 原理）/ `philosophy`（模型观）。
- `zh` 必填；`en` 必填，地道英文，≤95 字符，不许中文残留、不许机翻腔。
- `src` 写你自己的名字（`codex` 或 `agy`）。

## 六条硬规矩（不合格的条目会被我整条删掉）

1. **能被反驳**：写具体判断和判据。反例「多写测试」「上下文很重要」「要小心」。
2. **一句话一件事**：写不下就拆两条，别写段子。
3. **不抄名言、不署名**：不要「Knuth 说过」这类；转述观点就自己重写。
4. **不写会过期的东西**：不写死版本号、价格、日期、名额、模型代号、CLI flag（除非你在本机实测存在）。
5. **DSH 事实只能来自上面的 docs**：读不到就不写，禁止凭印象编界面名/命令名/配置项。可以读本机真实路径来核实（如 `~/.dsh/profiles/desktop/package.json`、插件目录）。
6. **不重复**：先读 `content/tips.jsonl`，已有意思相同的一律不写（换个说法也算重复）。

## 自检（提交前必须做）

```bash
node -e "const fs=require('fs');for(const l of fs.readFileSync(process.argv[1],'utf8').trim().split('\n'))JSON.parse(l)" 你的文件.jsonl
```
再自己数一遍：条数 ≥40、S 条 zh ≤40 字、M 条含 ≥2 个句号、en 无中文。
