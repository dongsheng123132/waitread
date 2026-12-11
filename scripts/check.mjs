#!/usr/bin/env node
/** Local gate: package identity, syntax, corpus shape. No network, no writes. */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseTips, TIER_RANK } from '../core/engine.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG = path.join(ROOT, 'adapters', 'dsh-wait-tips')
const failures = []
const ok = (msg) => console.log(`ok   ${msg}`)
const bad = (msg) => { failures.push(msg); console.log(`FAIL ${msg}`) }

const pkg = JSON.parse(fs.readFileSync(path.join(PKG, 'package.json'), 'utf8'))
pkg.name === 'dsh-wait-tips' ? ok('package name') : bad(`package name is ${pkg.name}`)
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

if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1) }
console.log('\nall checks passed')
