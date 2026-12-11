#!/usr/bin/env node
/** Zero-dependency CLI: the host that every terminal agent can fall back to. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTips, eligible, eligibleFor, pick, renderLine, tierFor } from '../../core/engine.mjs'
import { readState, writeState, markSeen, statePath } from '../../core/state.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CORPUS = path.join(HERE, '..', '..', 'content', 'tips.jsonl')

const argv = process.argv.slice(2)
const cmd = argv[0] || 'next'
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`)
  return i < 0 ? fallback : (argv[i + 1] ?? true)
}
const tips = parseTips(fs.readFileSync(CORPUS, 'utf8'))
const state = readState()

if (cmd === 'next') {
  const elapsed = Number(flag('elapsed', 6000))
  const tier = tierFor(elapsed)
  if (state.muted) { process.stdout.write(''); process.exit(0) }
  if (tier === 'hidden') { process.stdout.write(''); process.exit(0) }
  const tip = pick(eligibleFor(tips, tier), { seen: state.seen })
  if (flag('json', false)) {
    process.stdout.write(JSON.stringify({ tier, tip }) + '\n')
  } else {
    process.stdout.write(renderLine(tip) + '\n')
  }
  markSeen(state, tip.id)
  writeState(state)
} else if (cmd === 'watch') {
  // For Codex/T3Code/Orca: run in a side pane; it prints one line and exits.
  const started = Date.now()
  const wait = Number(flag('after', 5)) * 1000
  setTimeout(() => {
    const tier = tierFor(Date.now() - started)
    if (tier === 'hidden') return
    const tip = pick(eligibleFor(tips, tier), { seen: state.seen })
    if (tip) { process.stdout.write(renderLine(tip) + '\n'); markSeen(state, tip.id); writeState(state) }
  }, wait)
} else if (cmd === 'progress') {
  const total = tips.length
  const seen = Object.keys(state.seen).length
  process.stdout.write(`${seen}/${total} 条读过 · 冷却 30 天 · ${state.muted ? '已静音' : '开'}\n`)
} else if (cmd === 'mute' || cmd === 'unmute') {
  state.muted = cmd === 'mute'
  writeState(state)
  process.stdout.write(state.muted ? '已静音\n' : '已恢复\n')
} else if (cmd === 'export') {
  const fmt = flag('format', 'claude')
  if (fmt === 'claude') {
    const lines = eligible(tips, 'S').map((t) => (t.en ? `${t.zh} | ${t.en}` : t.zh))
    process.stdout.write(JSON.stringify({ spinnerTipsEnabled: true, spinnerTipsOverride: { excludeDefault: false, tips: lines } }, null, 2) + '\n')
  } else {
    process.stderr.write(`unknown format: ${fmt}\n`); process.exit(2)
  }
} else if (cmd === 'where') {
  process.stdout.write(statePath() + '\n')
} else {
  process.stderr.write('usage: waitread next [--elapsed ms] [--json] | watch [--after s] | progress | mute | unmute | export --format claude | where\n')
  process.exit(2)
}
