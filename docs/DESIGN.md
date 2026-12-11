# 设计裁决（2026-12-11，agy 任总指挥）

八条，按编号执行。结论 + 一句理由。

1. **定位**：AI 编程「等待态微阅读引擎」——等 AI 时读一点，出字即隐。不是语录数组，不是阅读器；绑定等待槽并自动退场，才能兼顾学习与心流。
2. **内容模型**：`id`（哈希）/ `tier`（S/M/L）/ `category` / `lang` / `body` / `source` / `booklet`+`order` / `sponsor`。三档：S ≤40 字、M ≤140 字三行、L ≤300 字一节。四类：工程哲学、Vibe Coding、AI 原理、快捷键。防重：本机共用一份状态文件，记 `seen`（30 天冷却）与进度。
3. **等待态 UX**：0–5s 隐藏；5–30s 出 S；30s–3m 升 M；3m+ 展 L 下一节（单次最多升两次，禁轮播）。流式输出、待审批/报错、窄屏、CI 一律静默。只读禁抢焦点，出字即收，`WAITREAD_OFF=1` 或一键关。
4. **宿主矩阵**：DSH 真嵌入（Cordis + slot，主战场）；T3Code/Orca/Hermes 接扩展点或旁路 CLI；Codex CLI 做旁路 TUI/statusline；**放弃 WorkBuddy**（托管无 UI 权，顶多出 skill）。只攻可控边界，强蹭封闭平台必烂尾。
5. **MVP**：只做 core + DSH 插件 + Claude 导出 + 内容库与两本小册子。不做云同步、账号、后台、广告、机翻。先在可控富 UI 验证完读率。
6. **仓库结构**：仓名 `waitread`，`core/` 内核，`content/` 内容，`adapters/` 外壳。DSH 包名 `dsh-waitread-tips`（照 DSH 规矩：包名 = 用户会搜的词，不放昵称；`cordis.patch.yml` 的 id 与 name 也等于包名）。
7. **赞助位**：限 S/M 档、占比 ≤5%；灰字 `[Sponsor]`，禁动效与跳转劫持；只收硬核技术；免费版可 `no_sponsor: true`。透明、低频、可关才不被骂。
8. **风险与禁区**：①宿主改版破 slot；②内容一周看腻；③污染 stdout / 拖慢主流程。**不该做**：为无钩子宿主做 PTY 劫持注入——稳定与供给定生死，黑科技毁口碑。

## 已落地的取舍（实施时补充）

- DSH 的 `SessionStandardProps` 是空接口——**Client 拿不到 `session.running`**。所以改成 Host 监听 `session/event` 汇总「是否在跑」，Client 每 2 秒取一次；取不到就静默（fail-closed）。
- 一轮一个 episode：Host 按 `since` 缓存当前条，避免 2 秒一轮的轮询把 339 条内容刷完。
- `conversation.input.activity` 是 single slot（被内置活动控件占着），`reasoning.body` 也是 single——都不能加塞，所以选 `conversation.composer.dock`（list slot，输入框正下方，正是等待时眼睛停留的位置）。
