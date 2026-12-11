window.__ModuleLoader__.load({
  id: 'dsh-wait-tips',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const CHANNEL = '/wait-tips'
    const POLL_MS = 2000

    const CSS = `
.dwt-root{display:flex;align-items:baseline;gap:8px;padding:2px 4px 2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);animation:dwt-in .4s ease-out both;user-select:text}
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
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'dsh-wait-tips',
          order: 20,
        }, WaitTip))
      },
    }
  },
})
