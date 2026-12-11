#!/usr/bin/env node
/**
 * Merge the pre-2026 tips packs in legacy/ into content/tips.jsonl.
 *
 * Idempotent: a tip already present by text (or id) is skipped, so running it
 * twice is safe. tips.jsonl stays the single source of truth; this script only
 * re-imports from the frozen archives.
 *
 *   node scripts/import-legacy.mjs [--dry-run]
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { parseTips } from '../core/engine.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CORPUS = path.join(ROOT, 'content', 'tips.jsonl')
const LEGACY = path.join(ROOT, 'legacy')
const dry = process.argv.includes('--dry-run')

const id = (text) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 12)
const tierOf = (zh) => (zh.length <= 34 ? 'S' : 'M')
const split = (line) => {
  const i = line.indexOf(' | ')
  return i < 0 ? [line.trim(), ''] : [line.slice(0, i).trim(), line.slice(i + 3).trim()]
}

const sources = []
const collect = (dir, file, src) => {
  const done = path.join(LEGACY, dir)
  if (!fs.existsSync(done)) return
  sources.push({ src, dir: done, file })
}
collect('claude-code-spinner-tips', 'tips', 'claude-code-spinner-tips')
collect('openclaw-waiting-tips', 'tips.json', 'openclaw-waiting-tips')
collect('i18n-spinner-tips', 'tips/zh.json', 'i18n-spinner-tips')

const incoming = []
for (const source of sources) {
  if (source.file === 'tips') {
    for (const name of fs.readdirSync(path.join(source.dir, 'tips'))) {
      for (const line of fs.readFileSync(path.join(source.dir, 'tips', name), 'utf8').split('\n')) {
        const s = line.trim()
        if (!s || s.startsWith('#') || s.startsWith('//')) continue
        const [zh, en] = split(s)
        if (zh) incoming.push({ zh, en, src: source.src })
      }
    }
  } else if (source.file === 'tips.json') {
    const data = JSON.parse(fs.readFileSync(path.join(source.dir, 'tips.json'), 'utf8'))
    for (const line of data.tips || []) {
      const [zh, en] = split(line)
      if (zh) incoming.push({ zh, en, src: source.src })
    }
  } else {
    const data = JSON.parse(fs.readFileSync(path.join(source.dir, source.file), 'utf8'))
    for (const line of data.tips || []) {
      const [zh, en] = split(line)
      if (zh) incoming.push({ zh, en, src: source.src })
    }
  }
}

const corpus = parseTips(fs.readFileSync(CORPUS, 'utf8'))
const have = new Set(corpus.map((t) => t.id))
const seenText = new Set(corpus.map((t) => t.zh))
const added = []
for (const tip of incoming) {
  const tipId = id(tip.zh)
  if (have.has(tipId) || seenText.has(tip.zh)) continue
  have.add(tipId)
  seenText.add(tip.zh)
  added.push({ id: tipId, tier: tierOf(tip.zh), cat: 'legacy', zh: tip.zh, en: tip.en, src: tip.src })
}

console.log(`incoming ${incoming.length} · already known ${incoming.length - added.length} · new ${added.length}`)
if (dry) { console.log('dry-run: nothing written'); process.exit(0) }
if (!added.length) process.exit(0)
const body = added.map((t) => JSON.stringify(t)).join('\n')
fs.appendFileSync(CORPUS, (body ? body : '') + '\n')
console.log(`corpus now ${corpus.length + added.length}`)
