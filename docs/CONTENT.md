# 内容规范

一条一行 JSON（JSONL），落在 `content/tips.jsonl`。

```json
{"id":"a1b2c3d4e5f6","tier":"S","cat":"craft","zh":"删代码比写代码更能提升系统质量","en":"Deleting code improves system quality more than adding code","src":"waitread"}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 文本哈希前 12 位；同一句话不要出现两次 |
| `tier` | 是 | `S` 一句话（≤40 字）/ `M` 三行（≤140 字）/ `L` 小册子一节（≤300 字） |
| `cat` | 是 | `craft` 工程哲学 / `vibe` Vibe Coding / `ai` AI 原理 / `philosophy` 模型观 / `booklet` 小册子 |
| `zh` / `en` | 是 / 建议 | 中文为正文；英文给非中文宿主与 locale 用 |
| `src` | 否 | 出处；转述他人观点写清楚 |
| `booklet` / `order` / `heading` | 否 | 仅 L 档小册子用 |

## 三条写作硬规矩

1. **一句话一件事**。写不下就拆成两条，不要写成段子。
2. **能被反驳**。「多写测试」是废话，「测试证明的不是它对，而是它没变」才是观点。
3. **不抄名言不署名**。引用了就写 `src`；不确定出处就自己重写一遍。

## 加内容的流程

```bash
# 追加一行 → 跑闸门 → 重新打包进 DSH 插件
node scripts/check.mjs
node adapters/dsh-wait-tips/scripts/build.mjs
```
