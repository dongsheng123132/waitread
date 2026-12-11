#!/usr/bin/env node
/** Local gate: package identity, syntax, corpus shape. No network, no writes. */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { parseTips, TIER_RANK } from '../core/engine.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG = path.join(ROOT, 'adapters', 'dsh-waitread-tips')
const failures = []
const ok = (msg) => console.log(`ok   ${msg}`)
const bad = (msg) => { failures.push(msg); console.log(`FAIL ${msg}`) }

const pkg = JSON.parse(fs.readFileSync(path.join(PKG, 'package.json'), 'utf8'))
pkg.name === 'dsh-waitread-tips' ? ok('package name') : bad(`package name is ${pkg.name}`)
pkg.dsh?.engines?.dsh ? ok('dsh.engines declared') : bad('dsh.engines missing')
// The Host compatibility gate reads the manifest's top-level `engines.dsh`
// (dsh-app-boot: plugin-compatibility.ts); the `dsh` block alone is not enforced.
pkg.engines?.dsh ? ok('engines.dsh declared (host-enforced)') : bad('top-level engines.dsh missing')
pkg.dsh?.bundle?.patch ? ok('bundle patch declared') : bad('dsh.bundle.patch missing')
pkg.dsh?.client?.platform === 'web' ? ok('client platform web') : bad('client platform missing')

const client = fs.readFileSync(path.join(PKG, 'client.js'), 'utf8')
const loadId = client.match(/__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/)?.[1]
loadId === pkg.name ? ok('client load id === package name') : bad(`client load id ${loadId} !== ${pkg.name}`)

for (const file of ['index.js', 'client.js', 'scripts/build.mjs']) {
  try { execFileSync(process.execPath, ['--check', path.join(PKG, file)]); ok(`syntax ${file}`) }
  catch (e) { bad(`syntax ${file}: ${e.message.split('\n')[0]}`) }
}
for (const file of pkg.files) {
  fs.existsSync(path.join(PKG, file)) ? ok(`file ${file}`) : bad(`declared file missing: ${file}`)
}

const tips = parseTips(fs.readFileSync(path.join(ROOT, 'content', 'tips.jsonl'), 'utf8'))
const counts = {}
for (const tip of tips) counts[tip.tier] = (counts[tip.tier] || 0) + 1
for (const tier of Object.keys(counts)) TIER_RANK[tier] === undefined ? bad(`unknown tier ${tier}`) : null
counts.S > 0 && counts.M > 0 ? ok(`corpus ${tips.length} (S ${counts.S} / M ${counts.M} / L ${counts.L || 0})`) : bad('corpus lacks S or M')
const ids = new Set(tips.map((t) => t.id))
ids.size === tips.length ? ok('corpus ids unique') : bad('duplicate tip ids')

// 内容侧硬规则：分类白名单、字数上限、id 规则、英文干净。违反就红，防止语料漂回拼盘。
const CAT_WHITELIST = new Set(['dsh', 'craft', 'vibe', 'ai', 'philosophy', 'booklet', 'legacy'])
const TIER_LIMIT = { S: 40, M: 140, L: 300 }
const CJK = /[\u4e00-\u9fff]/
const badCat = tips.filter((t) => !CAT_WHITELIST.has(t.cat))
badCat.length ? bad(`unknown cat: ${[...new Set(badCat.map((t) => t.cat))].join(',')}`) : ok('corpus cats in whitelist')
const overLen = tips.filter((t) => TIER_LIMIT[t.tier] && [...t.zh].length > TIER_LIMIT[t.tier])
overLen.length ? bad(`${overLen.length} tips over tier length`) : ok('corpus lengths within tier limits')
const idDrift = tips.filter((t) => crypto.createHash('sha1').update(t.zh).digest('hex').slice(0, 12) !== t.id)
idDrift.length ? bad(`${idDrift.length} tip ids != sha1(zh)[:12]`) : ok('corpus ids follow sha1(zh)')
const dirtyEn = tips.filter((t) => t.en && (CJK.test(t.en) || [...t.en].length > 95))
dirtyEn.length ? bad(`${dirtyEn.length} tips have chinese/overlong en`) : ok('corpus english clean')
const badLevel = tips.filter((t) => t.level !== undefined && ![1, 2, 3].includes(t.level))
badLevel.length ? bad(`${badLevel.length} tips have an invalid level`) : ok('corpus levels valid')
const noEn = tips.filter((t) => !t.en && t.cat !== 'booklet')
noEn.length ? bad(`${noEn.length} non-booklet tips missing en`) : ok('every non-booklet tip has en')

if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1) }
console.log('\nall checks passed')
