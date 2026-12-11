/** Pure selection logic: no I/O, no globals, deterministic under an injected rand(). */

export const TIER_RANK = { S: 0, M: 1, L: 2 }

/**
 * Which tier a wait of this length earns.
 * Under 5s show nothing: a flash of text reads as a glitch, not a gift.
 * @param {number} elapsedMs milliseconds the agent has been busy.
 * @returns {'hidden'|'S'|'M'}
 */
export function tierFor(elapsedMs) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 5000) return 'hidden'
  if (elapsedMs < 30000) return 'S'
  return 'M'
}

/**
 * Parse a JSONL corpus. One object per line; blank lines and `//` comments ignored.
 * @param {string} text file contents.
 */
export function parseTips(text) {
  const out = []
  text.split('\n').forEach((line, i) => {
    const s = line.trim()
    if (!s || s.startsWith('//')) return
    let tip
    try { tip = JSON.parse(s) } catch (e) { throw new Error(`tips line ${i + 1}: ${e.message}`) }
    if (!tip.id || !tip.zh) throw new Error(`tips line ${i + 1}: missing id/zh`)
    if (tip.tier !== undefined && TIER_RANK[tip.tier] === undefined) throw new Error(`tips line ${i + 1}: bad tier`)
    out.push({ tier: 'S', cat: 'craft', ...tip })
  })
  return out
}

/**
 * Tips readable at this tier: never show a long one to a short wait.
 * @param {Array} tips
 * @param {'S'|'M'|'L'} tier
 */
export function eligible(tips, tier) {
  const max = TIER_RANK[tier] ?? 0
  return tips.filter((t) => (TIER_RANK[t.tier] ?? 0) <= max)
}

/**
 * Prefer content written for this tier; fall back to shorter reads only when the
 * tier is empty, so a 45s wait gets a three-line read rather than a one-liner.
 * @param {Array} tips
 * @param {'S'|'M'|'L'} tier
 */
export function eligibleFor(tips, tier) {
  const exact = tips.filter((t) => t.tier === tier)
  return exact.length ? exact : eligible(tips, tier)
}

/**
 * Pick one tip, avoiding anything shown inside the cooldown window.
 * Falls back to the whole pool when everything is cooling, so a heavy user
 * still sees something rather than an empty line.
 * @param {Array} tips
 * @param {{seen?: Record<string, number>, now?: number, cooldownDays?: number, rand?: () => number}} opts
 */
export function pick(tips, opts = {}) {
  if (!tips.length) return null
  const { seen = {}, now = Date.now(), cooldownDays = 30, rand = Math.random, weights } = opts
  const cooldown = cooldownDays * 86400000
  const fresh = tips.filter((t) => !(seen[t.id] && now - seen[t.id] < cooldown))
  const pool = fresh.length ? fresh : tips
  if (!weights) return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]
  // Category weights let a deployment say which kind of line matters more:
  // judgment/philosophy above vendor facts. Equal-weight entries fall back to
  // the old uniform behaviour.
  const total = pool.reduce((sum, t) => sum + (weights[t.cat] ?? 1), 0)
  let cursor = rand() * total
  for (const tip of pool) {
    cursor -= weights[tip.cat] ?? 1
    if (cursor <= 0) return tip
  }
  return pool[pool.length - 1]
}

/** One line of text for a terminal, prefixed so it never looks like agent output. */
export function renderLine(tip) {
  const body = tip.zh && tip.en ? `${tip.zh}  |  ${tip.en}` : (tip.zh || tip.en)
  return `· ${body}`
}
