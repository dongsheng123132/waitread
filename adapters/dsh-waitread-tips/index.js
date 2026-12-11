/**
 * Host half of dsh-waitread-tips.
 *
 * The browser cannot see whether a Session is busy, so the Host watches the
 * Session event stream and answers one question over RPC: "is an agent running
 * right now, and if so which line should be on screen?" The Client renders it.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTips, eligibleFor, pick, tierFor } from './lib/engine.mjs'
import { readState, writeState, markSeen } from './lib/state.mjs'

export const name = 'dsh-waitread-tips'
/** No host service is required: session events and the RPC face are enough. */
export const inject = ['connection', 'webServer']

const HERE = path.dirname(fileURLToPath(import.meta.url))

/**
 * Turn a per-category target share into per-entry weights.
 * A category holding 14 entries and one holding 300 get the same total share.
 * @param {Array<{cat?: string}>} tips
 * @param {Record<string, number>} mix
 */
export function mixWeights(tips, mix) {
  const counts = {}
  for (const t of tips) counts[t.cat] = (counts[t.cat] || 0) + 1
  const weights = {}
  for (const [cat, n] of Object.entries(counts)) weights[cat] = ((mix[cat] ?? 0.1) / n) * 1000
  return weights
}
const CORPUS = path.join(HERE, 'data', 'tips.jsonl')
const CURATED = path.join(HERE, 'data', 'curated.json')
const CURATED_JA = path.join(HERE, 'data', 'curated.ja.json')
/** User-owned files: edit them with any editor; the plugin only reads. */
const CONFIG_DIR = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'waitread')
const CUSTOM = path.join(CONFIG_DIR, 'tips.jsonl')
const TODAY = path.join(CONFIG_DIR, 'today.md')
/**
 * `legacy` holds the old CLI cheatsheet dump imported from earlier builds. The
 * product is an "AI usage" line, so those stay in the corpus (CLI / other hosts
 * still read them) but do not rotate in the DSH line. Pass excludeCats: [] in the
 * patch config to bring them back.
 */
const DEFAULT_CONFIG = {
  idleMs: 120000,
  cooldownDays: 30,
  excludeCats: ['legacy'],
  rotateMs: 120000,
  /** Only one-line reads in the composer: long M paragraphs read as a wall of text. */
  displayTier: 'S',
  /** "auto" follows the client's DSH language; "zh" / "en" force one. */
  lang: 'auto',
  /**
   * `curated` rotates only the hand-picked set (content/curated.json): universal,
   * philosophical, one line. `all` falls back to the whole corpus minus excludeCats.
   */
  collection: 'curated',
  /**
   * Which kind of line deserves the wait. Judgment and craft outrank vendor
   * facts, and tool details sit in the middle: the product is "how to get
   * results out of AI", not a manual. Set {} for uniform rotation.
   */
  /**
   * Target share per category, not per entry: `ai` has 300+ facts, so a plain
   * count-weight would drown the judgment lines. These are converted into
   * per-category weights below, so a category with 14 entries gets the same
   * share as one with 300.
   */
  catMix: { philosophy: 0.22, craft: 0.18, vibe: 0.2, dsh: 0.25, ai: 0.15 },
}
/** A finished Turn stops the line immediately; anything else fades after idleMs. */
const END_EVENT = /^(turn\/end|session\/(idle|closed))$/

/**
 * Which language the host thinks the reader wants, used only when the client
 * cannot report its own DSH locale. Node inherits LANG/LC_ALL from the desktop
 * app, which runs with --lang=en-US, so this is a last resort.
 * @param {'auto'|'zh'|'en'} config
 */
function detectLang(config) {
  if (config === 'zh' || config === 'en') return config
  const env = String(process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANGUAGE || process.env.LANG || '')
  if (/zh/i.test(env)) return 'zh'
  if (/^[a-z]{2}/i.test(env)) return 'en'
  return 'zh'
}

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
 * Ids of the curated collection, or null when absent (then the whole corpus is used).
 * @param {string} file
 */
/**
 * id -> Japanese line, when the curated set has a translation.
 * @param {string} file
 */
function loadJa(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function loadCurated(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(parsed.ids) && parsed.ids.length ? new Set(parsed.ids) : null
  } catch {
    return null
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{idleMs?: number, cooldownDays?: number}} [config]
 */
export function apply(ctx, config = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...config }
  const jaLines = loadJa(CURATED_JA)
  const allTips = loadCorpus(CORPUS)
  const curatedIds = loadCurated(CURATED)
  const picked = cfg.collection === 'curated' && curatedIds ? allTips.filter((t) => curatedIds.has(t.id)) : allTips
  const tips = picked.length ? picked : allTips
  /**
   * sessionId -> { start: busy-since, last: last event seen }.
   * The tier is measured from `start`, never from `last`: a streaming Turn emits
   * events every few hundred ms, so measuring from the latest event would keep
   * elapsed under five seconds forever and the line would never appear.
   */
  const activity = new Map()
  /** One read per wait episode: do not burn the corpus on a 4-minute poll. */
  const episode = { since: 0, tier: '', tip: null, at: 0 }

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

  /** User-authored lines from ~/.config/waitread/tips.jsonl (hot-reloaded on mtime). */
  let customCache = { mtime: 0, tips: [] }
  function customTips() {
    try {
      const st = fs.statSync(CUSTOM)
      if (st.mtimeMs !== customCache.mtime) {
        const parsed = parseTips(fs.readFileSync(CUSTOM, 'utf8'))
        customCache = { mtime: st.mtimeMs, tips: parsed.map((t) => ({ ...t, src: 'mine' })) }
      }
    } catch {
      customCache = { mtime: 0, tips: [] }
    }
    return customCache.tips
  }

  /** Today's note, if the user keeps one. */
  function todayNote() {
    try {
      const text = fs.readFileSync(TODAY, 'utf8').trim()
      return { path: TODAY, text: text.slice(0, 600) }
    } catch {
      return { path: TODAY, text: '' }
    }
  }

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

  function stateReply(hold = false) {
    const snap = snapshot()
    if (!snap.running) {
      episode.since = 0
      episode.tier = ''
      episode.tip = null
      return { running: false }
    }
    const elapsed = Date.now() - snap.since
    const tier = elapsed < 5000 ? 'hidden' : cfg.displayTier
    if (tier === 'hidden') return { running: true, elapsed, tier, tip: null }

    const state = readState()
    if (state.muted) return { running: true, elapsed, tier, tip: null, muted: true }

    if (episode.since !== snap.since) {
      episode.since = snap.since
      episode.tier = ''
      episode.tip = null
      episode.at = 0
    }
    // A long turn should not keep one line on screen for eight minutes: re-pick on
    // the tier change, or every cfg.rotateMs inside the same tier.
    const due = !hold && episode.tip && Date.now() - episode.at >= cfg.rotateMs
    if (!episode.tip || episode.tier !== tier || due) {
      const base = cfg.excludeCats.length ? tips.filter((t) => !cfg.excludeCats.includes(t.cat)) : tips
      const pool = [...customTips(), ...base]
      const eligible = eligibleFor(pool, tier)
      const tip = pick(eligible, {
        seen: state.seen,
        cooldownDays: cfg.cooldownDays,
        weights: mixWeights(eligible, cfg.catMix),
      })
      episode.tier = tier
      episode.tip = tip
      episode.at = Date.now()
      if (tip) {
        markSeen(state, tip.id)
        writeState(state)
      }
    }
    if (!episode.tip) return { running: true, elapsed, tier, tip: null }
    const { id, zh, en, cat, tier: tipTier, booklet } = episode.tip
    return { running: true, elapsed, tier, tip: { id, zh, en, ja: jaLines[id] || null, cat, tier: tipTier, booklet: booklet ?? null } }
  }

  /**
   * A plugin cannot use `connection.rpc.handle` here: that helper reads
   * `owner.webServer` on the *consuming* context, where `webServer` is not
   * visible (verified: it throws "cannot get property webServer without
   * inject"). Mount the route on `webServer` directly, in a context that did
   * inject it — the same shape `client-connection` uses for `/api`.
   */
  function registerRpc() {
    ctx.inject(['webServer'], (web) => {
      web.effect(() => web.webServer.register({
        kind: 'prefix',
        path: '/wait-tips',
        handler: async (req, res) => {
          const send = (status, body) => {
            res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
            res.end(JSON.stringify(body))
          }
          if (req.method !== 'POST') return send(405, { error: 'method not allowed' })
          // Same browser-trust fence the built-in /api route uses; the route lives
          // on loopback, but an unauthenticated one would be reachable by any local
          // process, so reuse the host's own admission check.
          try {
            const admission = ctx.connection.admit(req)
            if (admission && admission.rejection) return send(admission.rejection, { error: admission.rejection === 401 ? 'unauthorized' : 'forbidden' })
          } catch {
            // A host without the browser fence (older build) keeps serving loopback only.
          }
          const endpoint = new URL(req.url, 'http://localhost').pathname.slice('/wait-tips/'.length)
          let body = ''
          try {
            for await (const chunk of req) body += chunk
          } catch {
            return send(400, { error: 'unreadable body' })
          }
          let message
          try { message = JSON.parse(body) } catch { return send(400, { error: 'body is not JSON' }) }
          const args = (message && message.payload && message.payload.args) || {}
          try {
            let value
            if (endpoint === 'state') value = { ok: true, value: { ...stateReply(args.hold === true), today: todayNote(), custom: customTips().length, lang: detectLang(cfg.lang) } }
            else if (endpoint === 'progress') value = { ok: true, value: progress() }
            else if (endpoint === 'mute') {
              const state = readState()
              state.muted = args.muted !== false
              writeState(state)
              value = { ok: true, value: progress() }
            } else return send(404, { error: `unknown endpoint: ${endpoint}` })
            return send(200, { type: 'server-response', rpcId: message.rpcId, result: value })
          } catch (error) {
            return send(200, { type: 'server-response', rpcId: message.rpcId, result: { ok: false, error: { code: 'wait-tips-failed', message: String(error && error.message || error) } } })
          }
        },
      }), 'wait-tips: rpc route')
    })
  }

  registerRpc()
}
