# 交接单 · waitread / dsh-wait-tips

> 写于 2026-12-11 10:55（Asia/Shanghai）。接手人：贺方升。上一棒：DSH 里的 lead（agy 任产品/架构总指挥）。

## 0. 一句话

等待态微阅读引擎已经做成可安装的 DSH 插件，**Host 逻辑端到端验过、插件已进 desktop profile**；
唯一没验的是「刷新页面后那一行字到底长什么样」。你接手的第一件事就是这件事。

## 1. 东西在哪

| 东西 | 路径 |
|---|---|
| 仓库（唯一真身） | `~/code/族-plugins/waitread` |
| DSH 插件包 | `adapters/dsh-waitread-tips`（已 `link:` 装进 desktop profile） |
| 内容库 | `content/tips.jsonl`（624 条，含 39 条 DSH 专属）+ `content/booklets/`（2 本） |
| 旧版四套归档 | `legacy/`（含各自 `.git`，只读），索引 `legacy/README.md` |
| 设计裁决 | `docs/DESIGN.md`（agy 的 8 条） |
| 宿主矩阵 | `docs/HOSTS.md` |
| 内容规范 | `docs/CONTENT.md` |
| 赞助位规则 | `docs/SPONSOR.md` |
| 阅读状态（跨宿主共享） | `~/.config/waitread/state.json` |
| 插件管理器日志 | `~/.dsh/profiles/desktop/.plugin-manager/logs/operation-HdnxGQ/` |

## 2. 今天真跑过的（可复现）

```bash
cd ~/code/族-plugins/waitread
npm test          # 9/9：core 6 条 + client 3 条（VM 里跑真 client.js）
node scripts/check.mjs   # 包名=load id、语法、624 条 id/分类/字数/英文闸门
```

Host 逻辑用假 ctx 端到端打过 RPC（`/tmp/waitharness.mjs`，可重写）：

| 场景 | 结果 |
|---|---|
| 空闲 | `running:false`，什么都不返回 |
| 刚开跑 t=0 | `tier:hidden`，不出字 |
| t=6s | `tier:S`，出一条（「命名是最便宜的文档」） |
| t=45s | `tier:M`，换成 M 档长读 |
| 120s 无任何 session 事件 | 自动 `running:false`（保守收） |
| `mute` | 立刻不出 |
| `turn/end` | 立刻收 |

安装事实：`~/.dsh/profiles/desktop/package.json` 里
`dsh-wait-tips: link:.../adapters/dsh-waitread-tips`，bundles 有这一行，管理器回 `application: applied`，
20 分钟内 `~/Library/Logs/DeepSeek Harness/crash-*.log` 没有 `dsh-wait-tips` / `duplicate factory`。

## 3. 没验的（你接手第一件事）

1. **刷新 DSH 页面（Cmd+R）**，随便发一个跑超过 5 秒的任务，看输入框下方是否出现一行灰字。
2. 看不到就按这个顺序查：
   - 设置 → 插件，确认「等待时读一句」在列表里且是开着的；
   - `curl -s http://127.0.0.1:53618/api/client-modules` 返回 401 属正常（要鉴权），不代表没装；
   - crash log 里搜 `dsh-wait-tips`：出现 `import failed` = 包结构问题，出现 `duplicate factory` = `client.js` 的 load id 跟包名不一致（现在是一致的，别改）；
   - 最后才怀疑 slot：`conversation.composer.dock` 是 list slot，只有 `variant==='composer'` 且选中了会话时才渲染。
3. 看到了就把 `README.md` 状态表那一行改成「已目视确认」，并把截图存 `docs/`。

## 4. 改一行内容 → 看到变化的完整链路

```bash
cd ~/code/族-plugins/waitread
# 1) 加一条：直接往 content/tips.jsonl 追加一行 JSON（字段见 docs/CONTENT.md）
# 2) 闸门
node scripts/check.mjs
# 3) 打包进插件（把 core 与 corpus 复制进 adapters/dsh-waitread-tips/lib、/data）
node adapters/dsh-waitread-tips/scripts/build.mjs
# 4) 刷新 DSH 页面
```

注意：第 3 步不能省。插件是自包含的（`lib/` + `data/` 是拷贝，不是软链），改 `core/` 或 `content/` 后不 build，插件里还是旧的。

## 5. 插件契约要点（踩过的，别重新发明）

- **slot 选的是 `conversation.composer.dock`**（`kind:'list'`, `scope:'session'`），输入框正下方。
  `conversation.input.activity` 是 single slot（被内置「分析中 / 深潜」占着），`conversation.chat.reasoning.body` 也是 single，都不能加塞。
- ~~**Client 拿不到 `session.running`**~~ **这条已证伪（2026-12-11 复核）**：宿主自己的
  `InputBar.tsx:72` 就在用 `useSession(s => s.running)`，客户端拿得到运行态。当前的「Host 汇总 + RPC 轮询」
  不是错、能跑，但**理由是错的**；下一步可以改成直接读 `useSession`，把 2s 轮询整条删掉。
  保留现状时仍按 fail-closed：RPC 失败就静默，绝不留幽灵字。
- **`client.js` 的 `__ModuleLoader__.load({id})` 必须等于 npm 包名**（`dsh-wait-tips`），cordis 行 id 也是它。三个名字同源，防 duplicate factory。
- **一轮一个 episode**：Host 按 `since` 缓存当前条，不然 2 秒一次的轮询会在几分钟内把整库刷完。
- **静默超时 120s**：长工具调用期间没有事件就当作结束。想放宽改 `index.js` 的 `DEFAULT_CONFIG.idleMs`（patch 里也能传 `idleMs`）。

## 6. 调试工具箱

```bash
# 假 ctx 端到端（不启动 DSH、不用重启）
cat > /tmp/h.mjs <<'JS'
import { apply } from '/Users/dosen8618607105700/code/族-plugins/waitread/adapters/dsh-waitread-tips/index.js'
let ev=()=>{},rpc=null
apply({on(n,f){if(n==='session/event')ev=f},inject(_n,cb){cb({connection:{rpc:{handle(_c,fn){rpc=fn}}}})}},{})
const call=(e,a={})=>rpc(e,{args:a})
console.log(call('state'))
ev({id:'s1'},{type:'turn/start'})
setTimeout(()=>{console.log(call('state'));console.log(call('progress'))},6000)
JS
WAITREAD_STATE=/tmp/h-state.json node /tmp/h.mjs

# 内容侧
node adapters/cli/waitread.mjs next --elapsed 6000     # 给终端宿主用
node adapters/cli/waitread.mjs progress
node adapters/cli/waitread.mjs mute

# 状态文件
cat ~/.config/waitread/state.json
```

## 7. 已知坑 / 风险

1. **宿主改版会破 slot**：升级 DSH 后先跑一遍第 3 节的目视确认；`conversation.composer.dock` 改名就要跟着改。
2. **Client 每 2 秒一次 RPC**：本地 HTTP，开销可忽略，但别改成 200ms。
3. **locale 未接线**：目前 UI 文案（「等待中 · 读一句」）走 `navigator.language` 判断，没用 Client locale 服务。
   DSH 的 UI 规范要求走 locale；要过审/上架插件市场前必须补。
4. **L 档（小册子）在 DSH 里没渲染**：现在只出 S/M；L 只用 CLI 能取到。
5. **`legacy/` 里已经没有嵌套 `.git`**：两个独立仓的 `.git` 已剥离，内容作为普通文件进根仓（克隆即完整）。历史在 GitHub，SHA 见 `legacy/README.md`。
6. **`src` 字段混了三种来源**（claude / openclaw / i18n / waitread）：写文案时按 `cat` 筛，不要按 `src`。

## 8. 下一步 backlog（按价值排）

1. **目视确认 + 截图**（30 秒，见 §3）——不做完，前面全是纸面验收。
2. **补 locale**：把「等待中 · 读一句 / While you wait」挪进 `locale/*.json`，Client 用 `props.t`。
3. **DSH 里支持 L 档**：30s→M、3min→L 一节，配一个「收起/展开」的点击。
4. **设置面板**：开关、静音、已读进度（复用 `dsh-skill-curator` 的 `settings.section` 写法）。
5. **赞助位**：按 `docs/SPONSOR.md` 实现，先只做字段与灰字渲染，不接任何网络。
6. **开源发布**：`gh repo create waitread --public`（**未做，等你点头**）。发布前把 `legacy/` 里的 `.git` 排除掉，只留源文件。
7. **Claude Code / OpenClaw 共用 corpus**：两边都改成读 `content/tips.jsonl`，别再各存一份。

## 9. 一句话交接

核心问题（Client 看不见运行态）已经用「Host 汇总 + RPC + 2 秒轮询」绕过去，逻辑和内容都验过；
剩下的是**一眼视觉确认**和**把 locale / L 档 / 设置面板补齐**。别推倒重来，槽位选对了。


## 10. 交接后复核结论（2026-12-11 11:2x，lead + agy 交叉审）

**三层判定**

| 层 | 结论 | 证据 |
|---|---|---|
| 包结构合法 | ✅ | `npm test` 15/15、`node scripts/check.mjs` 全过、语料闸门全绿 |
| 已进 profile 挂载图 | ✅ | desktop `package.json` deps=`link:`、bundles 含 `dsh-wait-tips`、`pnpm-lock` 有 link、`node_modules` 软链；管理器 `operations.jsonl` `2026-12-11T02:46:06Z application:"applied"` |
| 运行中已生效（宿主侧） | ✅（HMR 热挂载） | 官方 `plugin-manager` 文档原文：*Installing a new bundle can activate through HMR*；`application:"applied"` 即非 restart-required。desktop 宿主进程 pid 18224 启动于 2026-12-10 14:27，早于 12-11 10:46 安装，所以**生效不等于渲染** |
| 浏览器可见 | ❌ 到复核时为止 | 截图（会话运行中，输入框下方无灰字）；`~/.config/waitread/state.json` 从未被创建 = 客户端一次都没成功取到过条 |

**为什么刷新那一眼会看不到**：`dsh-client-modules` 文档写明 *"The injection rows carry the current graph on every
index render, so a reload always boots against the live composition"* —— 图是活的，但**页面还是 10:46 之前的渲染帧**，
`window.__DSH_BOOT__` 里根本没有这一行。所以：**先 Cmd+R 重载页面**（不是重启 App）；重载后仍无字，再重启 App。

**复核时改掉的 3 处真问题**（agy 提、逐条对源码/实测确认后修）

1. `index.js` 计时口径错：原来每个 `session/event` 都覆写 `since`，流式回合每几百毫秒一个事件 → `elapsed`
   永远 <5s → **永远 `hidden`，实际用户永远看不到字**（假 ctx 只发一个 `turn/start` 所以之前没暴露）。
   改：`activity` 存 `{start,last}`，档位按 `start` 算、静默超时按 `last` 算。新增 `test/host.test.mjs` 回归
   （300ms 一个事件连续 6s，仍须出 S 档）。
2. `content/tips.jsonl` L381/429/437 的 `zh` 被旧版导入按 `|` 截断成 `cat file` / `dict` / `command`，已补全；
   现全库 `zh` 无 ≤8 字符条目、`en` 无中文残留。
3. `package.json`：`engines.dsh` 补到**顶层**（宿主 `dsh-app-boot/plugin-compatibility.ts` 只读顶层，
   `dsh.engines` 不被强制）；`prepack` 原来指向包内不存在的 `scripts/check.mjs`，改成自包含语法门。
   `scripts/check.mjs` 同步加了顶层 `engines.dsh` 断言。

**agy 提但经复核不成立的两条**（不要照它改）

- “`rpc.handle` 里 `owner.webServer` 未 inject 会抛错、通道 404” —— 实测证伪：用同版 cordis 复刻
  `inject:[]` + `ctx.inject(['connection'])` + 服务内 `owner.webServer.register` 的调用，route 正常注册、不抛。
- “Client 看不到 running” —— 见上，`InputBar.tsx:72` 直接 `useSession(s => s.running)`。

**未做（等你点头）**：改成客户端直读 `running`（删掉 RPC 轮询）、多会话 episode 隔离、`state.json` 写锁、locale。


## 11. 语料扩写（2026-12-11 11:5x，codex + agy 双写，lead 收稿）

- 任务书 `content/_inbox/BRIEF.md`（字段、六条硬规矩、自检命令），原稿留档 `content/_inbox/{codex,agy}.jsonl`。
- **新入 71 条**：`dsh` 39（codex 16 + agy 23）、`craft` 16（codex）、`vibe` 8 + `philosophy` 8（agy）；
  tier 分布 S 59 / **M 12**（补上了原来 72 条 M 全是单句的窟窿）。语料 553 → **624**。
- **砍掉 9 条**：codex 的 8 条（界面 bug 观察、无法证实的细节、与 agy 重复）与 agy 1 条重复项。
- **事实核验**：agy 的 DSH 机制条目逐条对 `dsh/docs/subsystems/*.zh.md` 核过——压缩前先剪枝工具输出、
  `/plan` 走 `agent.steer()`、计划模式是软指引、子代理 `outputSchema`、网关拒 `developer` 角色与
  `max_completion_tokens` 都属实；codex 的 UI 条目用 asar 里真实文案验证（「恢复工作树」「获取可用模型」
  「自定义插件索引」等字符串确实存在），无法证实的一律删。
- **闸门加硬**（`scripts/check.mjs`）：`cat` 白名单、S≤40/M≤140/L≤300、`id === sha1(zh)[:12]`、
  `en` 无中文且 ≤95 字符、非 booklet 必须有 `en`。14 条 booklet 的历史 id 已按新规重算。
- 生效方式：插件把语料烤进 `adapters/dsh-waitread-tips/data/tips.jsonl`（build 已跑），**宿主需重启一次**才会读到新库。


## 12. 重启后仍然没字 → 真根因（2026-12-11 12:4x，隔离实例实测）

**现象**：App 重启（新端口 62771）后依旧看不到灰字；`~/.config/waitread/state.json` 从未生成。

**取证链**

1. 渲染层已加载：`~/Library/Application Support/@deepseek-ai/dsh-desktop/Code Cache/js/` 里重启后 12:36
   仍有 `dsh-wait-tips` 的 V8 字节码缓存 → 客户端 bundle 被取回并编译过。
2. 宿主路由没注册：`POST /wait-tips/state` 返回 **405**（对照 `POST /api/*` 返回 401），说明 webServer
   上根本没有这条 prefix 路由。
3. 隔离实例复现（`dsh web --profile web` + 装同一插件）拿到确切异常：
   `[waitread] rpc.handle THREW: cannot get property "webServer" without inject`。

**根因**：`connection.rpc.handle()` 在 `register()` 里读 `owner.webServer`，而 `owner` 是**消费方 context**
（Cordis traceable 把 `.ctx` 重绑到读取方，且有 shadow 时取原型），不是插件自己的 fiber context。
所以无论插件把 `connection` / `webServer` 写在 `inject` 里还是用 `ctx.inject([...])` 包起来，都拿不到
`webServer` → 抛错 → 路由没注册 → 客户端 `catch` 静默降级 → 永远 `tip=null`、永远不写 state.json。

> 教训：上一轮 agy 提过这条（“rpc.handle 里 owner.webServer 未 inject 会抛错”），我用一个玩具 cordis 脚本
> 证伪了它——玩具里 owner 恰好落在能拿 webServer 的 context 上，与真实插件 fiber 不同。**复刻玩具不能代替
> 真机复现**；这次用 `dsh web` 起真宿主才定位到。这一条应按 agy 原判记为真。

**修法**（`adapters/dsh-waitread-tips/index.js`）

- 不再用 `connection.rpc.handle`；改成 `ctx.inject(['webServer'], web => web.webServer.register({kind:'prefix',
  path:'/wait-tips', handler}))`，与 `client-connection` 挂 `/api` 的写法同源。
- handler 里自解析 JSON、按 `{type:'server-response', rpcId, result:{ok,value}}` 回包（客户端协议未变）。
- 用 `ctx.connection.admit(req)` 复用宿主浏览器鉴权：无 cookie → **401**（实测），不再裸奔。
- `export const inject = ['connection', 'webServer']`。

**验收**（隔离实例实测）

| 请求 | 结果 |
|---|---|
| `POST /wait-tips/state`（无 cookie） | 401 `{"error":"unauthorized"}` |
| `POST /wait-tips/state`（带 cookie） | 200 `{"ok":true,"value":{"running":false}}` |
| `POST /wait-tips/progress` | 200 `total: 624` |
| `POST /wait-tips/mute` | 200 `muted:true` |
| `POST /wait-tips/nope` | 404 |

`npm test` 17/17（新增“路由可达 / 401 / 404 / 非 POST 405”四条），`scripts/check.mjs` 全绿。
**还差最后一步**：桌面 App 再重启一次（host 半模块已改，必须重新 import），然后跑一个 >6 秒的任务看灰字。


### 12.1 验收通过（2026-12-11 16:14，重启后）

- `POST http://127.0.0.1:<port>/wait-tips/state`（不带 cookie）→ **401**，与 `/api/*` 同档；
  对照修复前是 **405**（路由不存在）。路由已挂上。
- `~/.config/waitread/state.json` 生成，`seen` **19 条**，时间跨度 **13:33 → 16:14**（跨多次重启稳定出条）：
  说明客户端在轮询、宿主在选条并落状态，整条「session 事件 → RPC → 渲染 → 记录」闭环成立。
- `npm test` 17/17、`scripts/check.mjs` 全绿；语料 624 条（含 39 条 `dsh`）。

**这条功能至此从「纸面验收」变成「运行验收」。**


## 13. 「看不到」的最后一段：它其实一直在显示（2026-12-11 16:31 截图定位）

**结论**：功能没坏，是**位置 + 语言**让人看不见。

- 截图放大底部状态栏可见：`3 turns 42 steps · 125 tok/s | 4.9M tok · Cache hit 97% |
  While you wait  Native array grouping | 16%`。
- 位置：`conversation.composer.dock` 在 rc.5 的 InputBar 里渲染成**输入框下面那条状态栏**，
  和 turn/token 统计同一行，12px 灰字，在窗口最底边。
- 语言：客户端用 `navigator.language` 判断中英，而桌面版固定 `--lang=en-US`，
  于是中文用户也拿到 `While you wait` + 英文正文 → 完全认不出来。

**修法**（`client.js`）：语料是中文正文（CONTENT.md），所以**有 `zh` 就显示中文**，
`en` 仅作兜底；标签固定「等待中 · 读一句」。客户端改动只需**刷新页面**（bundle rev 取 mtime），
不用重启宿主。

**遗留**：真正的 locale 接线仍在 backlog（应走宿主的 locale seat，而不是 navigator）；
另外这个 slot 天生在状态栏，若想更显眼（如输入框正上方）需要换 slot，得先在宿主里找可用的 list slot。


## 14. 换落点：从底部状态栏搬到输入框上方（codex + agy 会审）

用户原话：想要它在「Analyzing the request / Deep diving for 1m 34s」那一带。两路独立结论一致：

| 审查 | 选槽 | order | 理由 |
|---|---|---|---|
| codex | `conversation.input.dock` | 30 | 在 todo(0)、queue(20) 之后，最贴近输入卡 |
| agy | `conversation.input.dock` | -10 | 避开 queue 的负底边距与顶部渐隐 |
| lead（定稿） | `conversation.input.dock` | **10** | 排在 todo 之后、queue 之前：既避开 `QueueDock.module.css:21` 的负底边距重叠，又贴近输入卡 |

- 渲染点已核实：`ConversationContent.tsx:169` 在 InputBar 之前渲染该槽；`zone`（session+input）就绪才渲染。
- 备选均被否：`conversation.input.activity` 是 single 槽（内置活动行占用）；`conversation.input.overlay` 脱流不计高，会压住队列/输入。
- 客户端改动只需**刷新页面**生效（bundle rev 取 mtime），不用重启宿主。


## 15. 对齐修复 + 「用户自定义内容」会审（2026-12-11 16:5x）

**对齐**：dock 行是全宽容器，输入卡是窄的居中卡，所以看起来"歪"。
按 `TodoPanel.module.css:1-24` 的同一套变量对齐：
`width: calc(100% - 2*var(--dsh-composer-side-clearance) - 4*var(--dsh-composer-dock-inset))`、
`max-width: calc(var(--dsh-composer-card-max-width) - 4*var(--dsh-composer-dock-inset))`、`margin:0 auto` + `padding:0 12px`。

**产品会审（codex / agy 独立结论）**

| | codex | agy |
|---|---|---|
| 形态 | 默认关闭的**第二行** | 不加第二行，**单行内混排/切换** |
| 首批 | ①每日外语一句 ②下一步提醒 ③读书摘抄 | ①本地摘抄池（"已记住"降频）②外语短句卡（原地翻释义）③单条置顶 TODO |
| 坑 | 广告伤信任、每次换易噪音、勿用倒计时语气 | 双行挤压输入区、固定句横幅盲视、多语种字体截断、TODO 催促感与等待态冲突 |
| 商业化 | 跨设备加密同步付费 | 精选/创作者语料包 + 跨端记忆同步 |

**我的裁定（待用户点头）**：先不做双行（agy 的"挤压输入区"成立），也别做成随机混排（用户分不清这行是谁说的话）。
折中：**单行 + 明示来源**（`等待中 · 读一句` / `我的`），设置里三选一：只用平台 / 只用我的 / 交替；
首批只做**本地文本池（用户粘贴句单，按天轮换）**——零网络、零隐私、零成本；外语释义、TODO 提醒、跨端同步都往后排。


## 16. v0.2.0 内容与发布准备（2026-12-11 17:0x）

**定位收敛**：从「等待时读一句」收敛到「**AI 用法，从入门到高级**」——
怎么用 AI 拿到结果、模型的能力边界、DSH 这类 harness 的具体用法。外语卡 / TODO / 摘抄 / 广告全部不做。

**内容**（codex + agy 各写 40，我收 79）

| 来源 | 交稿 | 采用 | 说明 |
|---|---|---|---|
| codex | 40 | 39 | 删 1 条（上下文显示错位的临时 UI bug，不可长期成立） |
| agy | 40 | 40 | 全部保留 |

- 语料 624 → **703**；新增 79 条全部带 `level`（1 入门 24 / 2 进阶 32 / 3 高级 23）、
  cat 为 `vibe` 30 / `ai` 26 / `dsh` 23；tier 为 S 58 / M 21。
- 事实核验：DSH 条目在 app.asar 里逐条查文案（「管理索引源」「任务运行记录」「恢复默认模型」等均存在）；
  agy 的机制类（fork/压缩/定时任务补发/工作树清理/MCP 剥离凭据）与 `docs/subsystems/*.zh.md` 一致。

**行为改动**

- **旧速查移出 DSH 轮播**：`DEFAULT_CONFIG.excludeCats = ['legacy']`（214 条旧 Claude/CLI 速查仍在语料里，
  CLI 与其它宿主可取，DSH 不再显示）。想放回来：patch config 传 `excludeCats: []`。
- 修掉一条危险内容：`--dangerously-skip-permissions` 原先丢了「仅 CI」警告，已补回。
- 新增回归测试：旧速查不会进入 DSH 轮播（`npm test` 19/19）。

**发布准备**

- `package.json` 0.1.0 → **0.2.0**（根与插件）。
- 新增 [NOTICE.md](NOTICE.md)：逐条 `src` 的来源与许可边界（代码 MIT）。
- 新增 [docs/RELEASE.md](docs/RELEASE.md)：发布自检、建仓命令、GitHub 装一遍验证、release 正文要点、已知限制。
- README 重写为「AI 用法」定位，带截图、安装四路、语料分布、限制。

**发布前需要用户决定的一件事**：语料 438 条来自社区 spinner 合集，公开发布选 A（带 NOTICE 直接发）还是
B（只发原创 + 新写条目）。默认建议 A。


## 17. v0.3 交互形态（2026-12-11 17:2x，codex + agy 会审后定）

用户提的 5 个问题，两路结论 + 我的裁定：

| 问题 | codex | agy | 定稿 |
|---|---|---|---|
| 点击这行字 | 原地展开 | 原地展开，不跳外链 | **原地展开**（跳仓库打断心流） |
| 轮播节奏 | 1 分钟 | 2–3 分钟，1 分钟太吵 | **2 分钟**（`rotateMs` 可配） |
| 展开放什么 | 详情 + 可复制示例 + 折叠的今日计划/复盘 | 只放详情 + 今日便签，不堆 5 条 | **详情 + 今日便签 + 文件路径提示** |
| TODO 形态 | 两个自填问题 | 单文件便签（3 件事 + 一句总结），无勾选提醒 | **单文件 `today.md`，纯文本** |
| 用户自定义 | 本地 Markdown | 纯文件驱动 + 打开目录入口 | **两个文件**：`tips.jsonl` + `today.md`，插件只读 |

实现：

- 宿主：`rotateMs`（默认 120s）；`state` 接受 `hold`（面板展开时冻结轮换）；返回 `today` 与 `custom`；
  每次取条热读 `~/.config/waitread/tips.jsonl`（按 mtime 缓存），并入候选池并标记 `src: 'mine'`。
- 客户端：行尾 ⌄ 展开面板（分类/等级、英文、今日便签、两个文件路径），面板打开时 `hold=true`。
- 新增测试：同档内会换条（`rotateMs:300` 断言两次 id 不同）、旧速查不进轮播；`npm test` 20/20。
- 已为用户落两份模板文件（`today.md`、`tips.jsonl`），不存在也不报错。

**顺序**（两路一致）：① 展开 + 慢轮换（已做） ② 今日便签（已做） ③ 自定义 JSONL（已做） ④ AI 一键总结今日会话写回 today.md（未做）。


## 18. 去厂商化 + 心法优先（2026-12-11 17:2x，用户口径）

用户原话：「这个怎么去说 claude 了，最好是中性的」「之前的编程思维、接近哲学的是最好的，这个是更高的 AI 使用心法」。

- **去厂商化**：轮播池里 13 条带 Claude/OpenAI/GPT 等厂商名的条目（都被误标成 `ai`，其实是 Claude Code 产品说明书）
  统一归回 `legacy` —— 语料仍是 703 条（CLI 仍可取），但 DSH 轮播池里**厂商名归零**（脚本核过 = 0）。
- **心法优先**：选条从「按条数均匀」改成「**按目标占比**」。`catMix` 默认
  `philosophy 22% / craft 18% / vibe 20% / dsh 25% / ai 15%` —— 判断与工程心法合计 60%，
  工具细节 25%，AI 常识 15%。实现：`mixWeights()` 把目标占比折算成「每类总权重」，
  所以 14 条的 philosophy 和 312 条的 ai 拿到的份额一样大（否则大池子永远压死小池子）。
- 新增回归测试：类别占比按输出算、不按条数算（`npm test` 21/21）。
- 想恢复均匀轮播：patch config 里传 `catMix: {}`；想要纯心法：`catMix: {philosophy:0.5, craft:0.5}`。


## 20. v0.4.0：精品化 + 上架索引（2026-12-11 18:0x）

- **出处查证**：用户点名那句「删代码比写代码更能提升系统质量」出自社区合集
  `claude-spinner-tips`（本仓 `legacy/claude-code-spinner-tips/tips/wisdom.txt` 原句是「删除代码比写代码更有价值」），
  不是本仓原创；`src` 字段已如实标注。
- **精品化**：codex 从 703 条里按「通用 / 哲理 / ≤34 字 / 不重复」筛出 **85 条**（中位 24 字，零厂商名），
  写进 `content/curated.json`；插件 `collection: 'curated'` 默认只轮播它，`'all'` 放开全库。
  另有 21 条「差一点」清单待改写（`/tmp/near-miss-by-codex.json`，未入库）。
- **上架索引**：仓库根 `plugin-index.json`（格式 1），用宿主自带的
  `@deepseek-ai/dsh-plugin-market-index` 校验器验出 **VALID**，并生成了安装 spec；
  实装验证：用该 spec 装 → 启动 → `/wait-tips/state` 401 → `/wait-tips/progress` 报 **total: 85**（精选集生效）。
- **收录现状**：awesome-dsh-plugin（26k★）本身也是一个格式 1 索引，规则是「`dsh plugin add` 装得上、
  描述属实、分类正确、在维护」；其索引条目优先收 **npm 已发布**的包，GitHub-only 条目以命令形式收录。
  → 下一步二选一：提 PR 走 GitHub-only 条目，或先 `npm publish`（需用户给 OTP）。
