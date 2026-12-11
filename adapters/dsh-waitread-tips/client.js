window.__ModuleLoader__.load({
  id: 'dsh-waitread-tips',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const CHANNEL = '/wait-tips'
    const POLL_MS = 2000

    const CSS = `
.dwt-root{box-sizing:border-box;display:flex;align-items:baseline;gap:8px;margin:0 auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);animation:dwt-in .4s ease-out both;user-select:text;
  /* Same alignment recipe as the built-in dock panels (TodoPanel.module.css):
     the dock row is full-bleed, the composer card is narrower and centered. */
  width:calc(100% - var(--dsh-composer-side-clearance,16px)*2 - var(--dsh-composer-dock-inset,8px)*4);
  max-width:calc(var(--dsh-composer-card-max-width,952px) - var(--dsh-composer-dock-inset,8px)*4);
  padding:2px 12px 4px}
@media (prefers-reduced-motion:reduce){.dwt-root{animation:none}}
@keyframes dwt-in{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
.dwt-k{flex:none;letter-spacing:.02em;opacity:.75}
.dwt-b{color:var(--dsw-alias-label-secondary)}
.dwt-src{flex:none;opacity:.55;font-size:11px}
.dwt-spacer{flex:1}
.dwt-tog{flex:none;border:0;background:none;padding:0 2px;font:inherit;color:inherit;opacity:.5;cursor:pointer;line-height:1}
.dwt-tog:hover{opacity:.9}
.dwt-panel{box-sizing:border-box;margin:4px auto 0;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-specific-menu);border-radius:10px;
  width:calc(100% - var(--dsh-composer-side-clearance,16px)*2 - var(--dsh-composer-dock-inset,8px)*4);
  max-width:calc(var(--dsh-composer-card-max-width,952px) - var(--dsh-composer-dock-inset,8px)*4);
  padding:8px 12px 10px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dwt-tag{display:block;font-size:11px;opacity:.6;margin-bottom:2px}
.dwt-en{display:block;opacity:.8;margin-bottom:6px}
.dwt-h{font-size:11px;opacity:.6;margin:6px 0 2px}
.dwt-pre{margin:0;white-space:pre-wrap;font:inherit;color:var(--dsw-alias-label-secondary)}
.dwt-hint{display:block;font-size:11px;opacity:.5;margin-top:6px}
`

    function rid() {
      try { return crypto.randomUUID() } catch { return 'rpc-' + Date.now().toString(36) }
    }

    async function rpc(endpoint, args) {
      const res = await fetch(CHANNEL + '/' + endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: rid(), method: endpoint, payload: { args: args || {} } }),
      })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const envelope = await res.json()
      const result = envelope && envelope.result
      if (!result || result.ok !== true) throw new Error(result?.error?.message || 'request failed')
      return result.value
    }

    /**
     * Language source, in order: the host's DSH locale service (what the user
     * picked in Settings → Language), the language the Host reported, then zh.
     * `navigator.language` is useless here: the desktop app runs --lang=en-US.
     */
    function applyLocale(ctx) {
      const svc = ctx.get && ctx.get('locale')
      const read = () => {
        try {
          const snap = svc && svc.getSnapshot && svc.getSnapshot()
          const active = snap && String(snap.active || '')
          if (active === 'zh' || active === 'en') return active
        } catch { /* locale service absent: fall through */ }
        return null
      }
      localeRef.read = read
      if (svc && svc.subscribe) {
        try { svc.subscribe(() => { if (localeRef.onChange) localeRef.onChange() }) } catch { /* ignore */ }
      }
    }
    const localeRef = { read: () => null, onChange: null }

    function WaitTip() {
      const [tip, setTip] = React.useState(null)
      const [open, setOpen] = React.useState(false)
      const [meta, setMeta] = React.useState({ today: null, custom: 0, lang: 'zh' })
      React.useEffect(() => {
        let alive = true
        let busy = false
        const tick = async () => {
          try {
            // `hold` freezes rotation while the reader has the panel open.
            const value = await rpc('state', { hold: open })
            if (!alive) return
            setMeta({ today: value && value.today, custom: (value && value.custom) || 0, lang: (value && value.lang) || (localeRef.read() || 'zh') })
            if (value && value.running && value.tip) {
              busy = true
              setTip(value.tip)
            } else if (busy || tip) {
              busy = false
              setTip(null)
            }
          } catch {
            // Host not ready or RPC refused: stay silent rather than show a stale line.
            if (alive) setTip(null)
          }
        }
        tick()
        const timer = setInterval(tick, POLL_MS)
        return () => { alive = false; clearInterval(timer) }
      }, [open])

      if (!tip) return null
      const active = String(localeRef.read() || meta.lang || 'zh').slice(0, 2)
      const lang = active === 'ja' ? 'ja' : active === 'en' ? 'en' : 'zh'
      // Bilingual like the source collections: "删除代码比写代码更有价值 | Deleting code is more valuable".
      const primary = (lang === 'ja' ? (tip.ja || tip.en) : lang === 'en' ? tip.en : tip.zh) || tip.en || ''
      const secondary = lang === 'en' ? '' : (tip.en || '')
      const body = secondary && secondary !== primary ? primary + '  |  ' + secondary : primary
      const label = 'waitread'
      const tag = ['dsh-waitread-tips', tip.level ? 'L' + tip.level : null, tip.cat, tip.src === 'mine' ? (lang === 'en' ? 'mine' : '自己的') : null]
        .filter(Boolean).join(' · ')
      const today = meta.today
      const rows = [
        h('div', { className: 'dwt-root', 'data-wait-tips': tip.id, title: tip.cat },
          h('style', null, CSS),
          h('span', { className: 'dwt-k' }, label),
          h('span', { className: 'dwt-b' }, body),
          tip.booklet ? h('span', { className: 'dwt-src' }, '小册子') : null,
          h('span', { className: 'dwt-spacer' }),
          h('button', {
            className: 'dwt-tog',
            'aria-label': open ? '收起' : '展开',
            'aria-expanded': open ? 'true' : 'false',
            onClick: () => setOpen(!open),
          }, open ? '⌃' : '⌄'),
        ),
      ]
      if (open) {
        rows.push(h('div', { className: 'dwt-panel' },
          h('span', { className: 'dwt-tag' }, tag),
          tip.en ? h('span', { className: 'dwt-en' }, tip.en) : null,
          h('span', { className: 'dwt-h' }, '今日便签'),
          today && today.text
            ? h('pre', { className: 'dwt-pre' }, today.text)
            : h('pre', { className: 'dwt-pre' }, '（还没有内容。写今天要推进的三件事，AI 跑完后补一句复盘。）'),
          h('span', { className: 'dwt-hint' },
            '编辑 ' + ((today && today.path) || '~/.config/waitread/today.md') +
            ' · 自己的 tips：~/.config/waitread/tips.jsonl（当前 ' + meta.custom + ' 条）'),
        ))
      }
      return rows
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        applyLocale(ctx)
        // Render above the composer card (next to the "Deep diving for 1m 34s" activity
        // line), not in the bottom status bar: `conversation.composer.dock` lands in the
        // footer strip where nobody looks. `conversation.input.dock` is a list/session
        // slot rendered by ConversationContent right before the InputBar.
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'dsh-waitread-tips',
          // Between the todo dock (0) and the queued-message dock (20). Not after
          // queue: QueueDock.module.css:21 gives queued messages a negative bottom
          // margin that pulls them onto the card, so a later row would sit in that
          // overlap.
          order: 10,
        }, WaitTip))
      },
    }
  },
})
