#!/usr/bin/env node
/** Claude Code has one hook: spinnerTipsOverride. Merge, never replace. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTips, eligible } from '../../core/engine.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CORPUS = path.join(HERE, '..', '..', 'content', 'tips.jsonl')
const SETTINGS = process.env.CLAUDE_SETTINGS || path.join(os.homedir(), '.claude', 'settings.json')
const dry = process.argv.includes('--dry-run')

const tips = eligible(parseTips(fs.readFileSync(CORPUS, 'utf8')), 'S')
const incoming = tips.map((t) => (t.en ? `${t.zh} | ${t.en}` : t.zh))

let settings = {}
try { settings = JSON.parse(fs.readFileSync(SETTINGS, 'utf8')) } catch { settings = {} }
const current = settings.spinnerTipsOverride?.tips ?? []
const merged = [...current, ...incoming.filter((t) => !current.includes(t))]

const next = { ...settings, spinnerTipsEnabled: true, spinnerTipsOverride: { excludeDefault: false, tips: merged } }
console.log(`settings: ${SETTINGS}`)
console.log(`existing ${current.length} + new ${merged.length - current.length} = ${merged.length}`)
if (dry) { console.log('dry-run: nothing written'); process.exit(0) }
fs.mkdirSync(path.dirname(SETTINGS), { recursive: true })
fs.writeFileSync(SETTINGS, JSON.stringify(next, null, 2) + '\n')
console.log('written. Restart Claude Code to see them.')
