#!/usr/bin/env node
/**
 * 收稿闸门：校验 content/_inbox/*.jsonl 的候选条目，输出可入库 / 被拒清单。
 * 只读，不改语料；入库由 scripts/merge-inbox.mjs 负责。
 *
 *   node scripts/intake.mjs content/_inbox/level-codex.jsonl [更多文件…] [--dump]
 *
 * 规则与 docs/CONTENT.md 一致：cat 白名单、tier 字数、M 必须真多句、
 * id 规则、英文干净、与现有语料及本次其它文件不重复。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CORPUS = path.join(ROOT, 'content', 'tips.jsonl')
const EXISTING = fs.readFileSync(CORPUS, 'utf8').trim().split('\n').map(JSON.parse)
const CATS = new Set(['dsh', 'craft', 'vibe', 'ai', 'philosophy', 'booklet', 'legacy'])
const LIMIT = { S: 40, M: 140, L: 300 }
const CJK = /[\u4e00-\u9fff]/
const len = (s) => [...(s || '')].length
const idOf = (zh) => crypto.createHash('sha1').update(zh).digest('hex').slice(0, 12)
const norm = (s) => s.toLowerCase().replace(/[\s`'"“”‘’·—（）()，,。.：:；;、!！?？|/\\-]/g, '')
const bigrams = (s) => {
  const t = [...s]
  const out = new Set()
  for (let i = 0; i < t.length - 1; i++) out.add(t[i] + t[i + 1])
  return out
}
const jac = (a, b) => {
  const A = bigrams(a)
  const B = bigrams(b)
  let hit = 0
  for (const x of A) if (B.has(x)) hit++
  return hit / (A.size + B.size - hit || 1)
}

const files = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const accepted = []
const rejected = []
const seen = new Map(EXISTING.map((t) => [norm(t.zh), t.id]))

for (const file of files) {
  if (!fs.existsSync(file)) { console.log(`!! 文件不存在: ${file}`); continue }
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n')
  lines.forEach((line, i) => {
    const where = `${path.basename(file)}:${i + 1}`
    let t
    try { t = JSON.parse(line) } catch { rejected.push([where, 'JSON 解析失败']); return }
    const bad = []
    for (const field of ['tier', 'cat', 'zh', 'en']) if (!t[field]) bad.push(`缺 ${field}`)
    if (bad.length) { rejected.push([where, bad.join('/')]); return }
    if (!LIMIT[t.tier]) bad.push(`tier 非法:${t.tier}`)
    if (!CATS.has(t.cat)) bad.push(`cat 非法:${t.cat}`)
    if (LIMIT[t.tier] && len(t.zh) > LIMIT[t.tier]) bad.push(`${t.tier} 超长 ${len(t.zh)}>${LIMIT[t.tier]}`)
    if (t.tier === 'M' && (t.zh.match(/[。！？.!?]/g) || []).length < 2) bad.push('M 不是 2-3 句')
    if (t.level !== undefined && ![1, 2, 3].includes(t.level)) bad.push(`level 非法:${t.level}`)
    if (process.env.REQUIRE_LEVEL === '1' && ![1, 2, 3].includes(t.level)) bad.push('level 缺失')
    if (len(t.en) > 95) bad.push(`en 超长 ${len(t.en)}`)
    if (CJK.test(t.en)) bad.push('en 有中文')
    if (len(t.zh) < 8) bad.push('zh 太短')
    const nz = norm(t.zh)
    if (seen.has(nz)) bad.push(`与已有/前文重复 ${seen.get(nz)}`)
    else {
      const hit = EXISTING.find((e) => jac(nz, norm(e.zh)) > 0.72)
      if (hit) bad.push(`近重复于 ${hit.id}「${hit.zh.slice(0, 22)}」`)
      const peer = accepted.find((a) => jac(nz, norm(a.zh)) > 0.72)
      if (peer) bad.push(`与本次另一条近重复「${peer.zh.slice(0, 22)}」`)
    }
    if (bad.length) { rejected.push([where, bad.join('；')]); return }
    t.id = idOf(t.zh)
    seen.set(nz, t.id)
    accepted.push(t)
  })
}

const by = (key) => accepted.reduce((acc, t) => {
  const v = t[key]
  acc[v] = (acc[v] || 0) + 1
  return acc
}, {})
console.log(`\n== 可入库 ${accepted.length} 条 | 被拒 ${rejected.length} 条`)
console.log('   tier:', JSON.stringify(by('tier')))
console.log('   cat :', JSON.stringify(by('cat')))
console.log('   level:', JSON.stringify(by('level')))
for (const [where, reason] of rejected) console.log(`  ✗ ${where}  ${reason}`)
if (process.argv.includes('--dump')) {
  const out = path.join(ROOT, 'content', '_inbox', 'accepted.jsonl')
  fs.writeFileSync(out, accepted.map((t) => JSON.stringify(t)).join('\n') + '\n')
  console.log(`  → ${path.relative(ROOT, out)}`)
}
