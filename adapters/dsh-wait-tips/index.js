/**
 * Host half of dsh-wait-tips.
 *
 * The browser cannot see whether a Session is busy, so the Host watches the
 * Session event stream and answers one question over RPC: "is an agent running
 * right now, and if so which line should be on screen?" The Client renders it.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTips, eligibleFor, pick, tierFor } from './lib/engine.mjs'
import { readState, writeState, markSeen } from './lib/state.mjs'

export const name = 'dsh-wait-tips'
/** No host service is required: session events and the RPC face are enough. */
export const inject = []

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CORPUS = path.join(HERE, 'data', 'tips.jsonl')
const DEFAULT_CONFIG = { idleMs: 120000, cooldownDays: 30 }
/** A finished Turn stops the line immediately; anything else fades after idleMs. */
const END_EVENT = /^(turn\/end|session\/(idle|closed))$/

/**
 * @param {string} file
 * @returns {Array} tips, or [] when the bundle lost its corpus
 */
function loadCorpus(file) {
  try {
    return parseTips(fs.readFileSync(file, 'utf8'))
  } catch {
    // An empty line is a safe degradation; throwing here would fail the whole profile boot.
    return []
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{idleMs?: number, cooldownDays?: number}} [config]
 */
export function apply(ctx, config = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...config }
  const tips = loadCorpus(CORPUS)
  /**
   * sessionId -> { start: busy-since, last: last event seen }.
   * The tier is measured from `start`, never from `last`: a streaming Turn emits
   * events every few hundred ms, so measuring from the latest event would keep
   * elapsed under five seconds forever and the line would never appear.
   */
  const activity = new Map()
  /** One read per wait episode: do not burn the corpus on a 4-minute poll. */
  const episode = { since: 0, tier: '', tip: null }

  ctx.on('session/event', (session, event) => {
    try {
      const id = String(session?.id ?? session?.sessionId ?? 'default')
      const type = String(event?.type ?? event?.event?.type ?? '')
      if (END_EVENT.test(type)) {
        activity.delete(id)
        return
      }
      const now = Date.now()
      const seen = activity.get(id)
      if (seen) seen.last = now
      else activity.set(id, { start: now, last: now })
    } catch {
      // A malformed event must never break the Session loop; skipping it only costs one tick of freshness.
    }
  })

  function snapshot() {
    const now = Date.now()
    for (const [key, entry] of activity) if (now - entry.last > cfg.idleMs) activity.delete(key)
    let since = 0
    for (const entry of activity.values()) since = since ? Math.min(since, entry.start) : entry.start
    return { running: activity.size > 0, since, sessions: activity.size }
  }

  function progress() {
    const state = readState()
    return { total: tips.length, seen: Object.keys(state.seen).length, muted: !!state.muted, cooldownDays: cfg.cooldownDays }
  }

  function stateReply() {
    const snap = snapshot()
    if (!snap.running) {
      episode.since = 0
      episode.tier = ''
      episode.tip = null
      return { running: false }
    }
    const elapsed = Date.now() - snap.since
    const tier = tierFor(elapsed)
    if (tier === 'hidden') return { running: true, elapsed, tier, tip: null }

    const state = readState()
    if (state.muted) return { running: true, elapsed, tier, tip: null, muted: true }

    if (episode.since !== snap.since) {
      episode.since = snap.since
      episode.tier = ''
      episode.tip = null
    }
    if (!episode.tip || episode.tier !== tier) {
      const tip = pick(eligibleFor(tips, tier), { seen: state.seen, cooldownDays: cfg.cooldownDays })
      episode.tier = tier
      episode.tip = tip
      if (tip) {
        markSeen(state, tip.id)
        writeState(state)
      }
    }
    if (!episode.tip) return { running: true, elapsed, tier, tip: null }
    const { id, zh, en, cat, tier: tipTier, booklet } = episode.tip
    return { running: true, elapsed, tier, tip: { id, zh, en, cat, tier: tipTier, booklet: booklet ?? null } }
  }

  ctx.inject(['connection'], (inner) => {
    inner.connection.rpc.handle('/wait-tips', (endpoint, payload) => {
      const args = (payload && payload.args) || {}
      try {
        if (endpoint === 'state') return { ok: true, value: stateReply() }
        if (endpoint === 'progress') return { ok: true, value: progress() }
        if (endpoint === 'mute') {
          const state = readState()
          state.muted = args.muted !== false
          writeState(state)
          return { ok: true, value: progress() }
        }
        return { ok: false, error: { code: 'unknown-endpoint', message: `unknown endpoint: ${endpoint}` } }
      } catch (error) {
        return { ok: false, error: { code: 'wait-tips-failed', message: String(error?.message ?? error) } }
      }
    })
  })
}
