#!/usr/bin/env node
/** Copy the shared core and corpus into the bundle so it stays self-contained when installed. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PKG = path.resolve(HERE, '..')
const ROOT = path.resolve(PKG, '..', '..')

fs.mkdirSync(path.join(PKG, 'lib'), { recursive: true })
fs.mkdirSync(path.join(PKG, 'data'), { recursive: true })
for (const file of ['engine.mjs', 'state.mjs']) {
  fs.copyFileSync(path.join(ROOT, 'core', file), path.join(PKG, 'lib', file))
}
fs.copyFileSync(path.join(ROOT, 'content', 'tips.jsonl'), path.join(PKG, 'data', 'tips.jsonl'))
// 精选集：插件默认只轮播它的成员。
fs.copyFileSync(path.join(ROOT, 'content', 'curated.json'), path.join(PKG, 'data', 'curated.json'))
const ja = path.join(ROOT, 'content', 'curated.ja.json')
if (fs.existsSync(ja)) fs.copyFileSync(ja, path.join(PKG, 'data', 'curated.ja.json'))
const lines = fs.readFileSync(path.join(PKG, 'data', 'tips.jsonl'), 'utf8').trim().split('\n').length
console.log(`bundled ${lines} tips into ${path.relative(process.cwd(), path.join(PKG, 'data', 'tips.jsonl'))}`)
