# 交接单 · waitread / dsh-wait-tips

> 写于 2026-12-11 10:55（Asia/Shanghai）。接手人：贺方升。上一棒：DSH 里的 lead（agy 任产品/架构总指挥）。

## 0. 一句话

等待态微阅读引擎已经做成可安装的 DSH 插件，**Host 逻辑端到端验过、插件已进 desktop profile**；
唯一没验的是「刷新页面后那一行字到底长什么样」。你接手的第一件事就是这件事。

## 1. 东西在哪

| 东西 | 路径 |
|---|---|
| 仓库（唯一真身） | `~/code/族-plugins/waitread` |
| DSH 插件包 | `adapters/dsh-wait-tips`（已 `link:` 装进 desktop profile） |
| 内容库 | `content/tips.jsonl`（553 条）+ `content/booklets/`（2 本） |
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
node scripts/check.mjs   # 包名=load id、语法、553 条 id 唯一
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
`dsh-wait-tips: link:.../adapters/dsh-wait-tips`，bundles 有这一行，管理器回 `application: applied`，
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
# 3) 打包进插件（把 core 与 corpus 复制进 adapters/dsh-wait-tips/lib、/data）
node adapters/dsh-wait-tips/scripts/build.mjs
# 4) 刷新 DSH 页面
```

注意：第 3 步不能省。插件是自包含的（`lib/` + `data/` 是拷贝，不是软链），改 `core/` 或 `content/` 后不 build，插件里还是旧的。

## 5. 插件契约要点（踩过的，别重新发明）

- **slot 选的是 `conversation.composer.dock`**（`kind:'list'`, `scope:'session'`），输入框正下方。
  `conversation.input.activity` 是 single slot（被内置「分析中 / 深潜」占着），`conversation.chat.reasoning.body` 也是 single，都不能加塞。
- **Client 拿不到 `session.running`**：`SessionStandardProps` 是空接口。所以运行态由 Host 监听 `session/event` 汇总，
  Client 每 2 秒打一次 RPC `/wait-tips/state`。失败就静默（fail-closed），绝不留幽灵字。
- **`client.js` 的 `__ModuleLoader__.load({id})` 必须等于 npm 包名**（`dsh-wait-tips`），cordis 行 id 也是它。三个名字同源，防 duplicate factory。
- **一轮一个 episode**：Host 按 `since` 缓存当前条，不然 2 秒一次的轮询会在几分钟内把 553 条刷完。
- **静默超时 120s**：长工具调用期间没有事件就当作结束。想放宽改 `index.js` 的 `DEFAULT_CONFIG.idleMs`（patch 里也能传 `idleMs`）。

## 6. 调试工具箱

```bash
# 假 ctx 端到端（不启动 DSH、不用重启）
cat > /tmp/h.mjs <<'JS'
import { apply } from '/Users/dosen8618607105700/code/族-plugins/waitread/adapters/dsh-wait-tips/index.js'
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
