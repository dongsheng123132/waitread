# 内容规范

一条一行 JSON（JSONL），落在 `content/tips.jsonl`。

```json
{"id":"a1b2c3d4e5f6","tier":"S","cat":"craft","zh":"删代码比写代码更能提升系统质量","en":"Deleting code improves system quality more than adding code","src":"waitread"}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | `sha1(zh)` 十六进制前 12 位（闸门会校验）；同一句话不要出现两次 |
| `tier` | 是 | `S` 一句话（≤40 字）/ `M` **2–3 句**短读（60–120 字，必须真多句，一句话别塞 M）/ `L` 小册子一节（≤300 字） |
| `cat` | 是 | `dsh` DSH 自身用法 / `craft` 工程哲学 / `vibe` Vibe Coding / `ai` AI 原理 / `philosophy` 模型观 / `booklet` 小册子（`legacy` 为历史导入残留，不再新增） |
| `zh` / `en` | 是 / 是（booklet 可缺） | 中文为正文；英文给非中文宿主与 locale 用，≤95 字符、不许中文残留 |
| `src` | 否 | 出处；转述他人观点写清楚 |
| `level` | 否 | `1` 入门 / `2` 进阶 / `3` 高级；按读者熟练度分层用 |
| `booklet` / `order` / `heading` | 否 | 仅 L 档小册子用 |

## 三条写作硬规矩

1. **一句话一件事**。写不下就拆成两条，不要写成段子。
2. **能被反驳**。「多写测试」是废话，「测试证明的不是它对，而是它没变」才是观点。
3. **不抄名言不署名**。引用了就写 `src`；不确定出处就自己重写一遍。

## 加内容的流程

```bash
# 追加一行 → 跑闸门 → 重新打包进 DSH 插件
node scripts/check.mjs
node adapters/dsh-waitread-tips/scripts/build.mjs
```


## 用户自己的内容（v0.3 起）

插件会额外读两个**用户自己的**文件（不存在就跳过，不影响运行）：

| 文件 | 作用 |
|---|---|
| `~/.config/waitread/tips.jsonl` | 自己的 tips，格式同本规范（`id` 可省，插件按 `sha1(zh)` 生成）。会并入轮播池，来源标记为 `mine` |
| `~/.config/waitread/today.md` | 今日便签。点开那行字的 ⌄ 面板会显示它；建议只写「今天要推进的两三件事 + 一句复盘」 |

这两个文件由用户自己用任何编辑器维护；插件只读、不写。


## 精选集（v0.4 起）

`content/curated.json` 列出「可以出现在输入框上方」的条目 id。进入精选集的门槛（缺一不可）：

1. **通用**——不点名厂商、产品、框架、CLI 参数、版本号；
2. **哲理/判断**——读完能改变做法，不是知识点转述；
3. **极简**——中文 ≤34 字（目标 ≤26）；
4. **不重复**——近义只留最好的一条。

`content/tips.jsonl` 仍是全库（703 条），贡献照收；精选集由维护者定期复筛。
插件配置 `collection: 'curated' | 'all'` 决定轮播范围，默认 `curated`。
