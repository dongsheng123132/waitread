window.__ModuleLoader__.load({
  id: 'dsh-wait-tips',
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
     * Corpus is Chinese-primary (docs/CONTENT.md) and the desktop app runs with a
     * fixed `--lang=en-US`, so `navigator.language` reports "en" even for a Chinese
     * reader — that is how the line rendered as "While you wait" and went unnoticed.
     * Show the Chinese line whenever the tip has one; English is the fallback.
     * (Locale wiring is still on the backlog and will make this a real switch.)
     */

    function WaitTip() {
      const [tip, setTip] = React.useState(null)
      React.useEffect(() => {
        let alive = true
        let busy = false
        const tick = async () => {
          try {
            const value = await rpc('state')
            if (!alive) return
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
      }, [])

      if (!tip) return null
      const body = tip.zh || tip.en || ''
      const label = tip.zh ? '等待中 · 读一句' : 'While you wait'
      return h('div', { className: 'dwt-root', 'data-wait-tips': tip.id, title: tip.cat },
        h('style', null, CSS),
        h('span', { className: 'dwt-k' }, label),
        h('span', { className: 'dwt-b' }, body),
        tip.booklet ? h('span', { className: 'dwt-src' }, '小册子') : null,
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        // Render above the composer card (next to the "Deep diving for 1m 34s" activity
        // line), not in the bottom status bar: `conversation.composer.dock` lands in the
        // footer strip where nobody looks. `conversation.input.dock` is a list/session
        // slot rendered by ConversationContent right before the InputBar.
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'dsh-wait-tips',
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
