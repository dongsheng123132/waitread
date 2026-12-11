import test from 'node:test'
import assert from 'node:assert/strict'
import { tierFor, parseTips, eligible, eligibleFor, pick, renderLine } from '../engine.mjs'

test('tier: silence before 5s, S then M', () => {
  assert.equal(tierFor(0), 'hidden')
  assert.equal(tierFor(4999), 'hidden')
  assert.equal(tierFor(5000), 'S')
  assert.equal(tierFor(29999), 'S')
  assert.equal(tierFor(30000), 'M')
})

test('parseTips: skips blanks and comments, rejects broken lines', () => {
  const tips = parseTips(['// header', '', '{"id":"a","zh":"甲"}', '{"id":"b","zh":"乙","tier":"M"}'].join('\n'))
  assert.equal(tips.length, 2)
  assert.equal(tips[0].tier, 'S')
  assert.equal(tips[1].tier, 'M')
  assert.throws(() => parseTips('{"zh":"no id"}'), /missing id/)
})

test('eligible: a short wait never gets a long read', () => {
  const tips = [{ id: 's', zh: '短', tier: 'S' }, { id: 'm', zh: '中', tier: 'M' }]
  assert.deepEqual(eligible(tips, 'S').map((t) => t.id), ['s'])
  assert.deepEqual(eligible(tips, 'M').map((t) => t.id), ['s', 'm'])
})

test('eligibleFor: a long wait gets a long read, not a one-liner', () => {
  const tips = [{ id: 's', zh: '短', tier: 'S' }, { id: 'm', zh: '中', tier: 'M' }]
  assert.deepEqual(eligibleFor(tips, 'M').map((t) => t.id), ['m'])
  assert.deepEqual(eligibleFor(tips, 'S').map((t) => t.id), ['s'])
  assert.deepEqual(eligibleFor([{ id: 's', zh: '短', tier: 'S' }], 'M').map((t) => t.id), ['s'])
})

test('pick: skips cooling entries, falls back when all are cooling', () => {
  const now = 1_000_000_000_000
  const tips = [{ id: 'a', zh: '甲' }, { id: 'b', zh: '乙' }]
  const seen = { a: now - 1000 }
  assert.equal(pick(tips, { seen, now, rand: () => 0 }).id, 'b')
  assert.ok(pick(tips, { seen: { a: now, b: now }, now, rand: () => 0 }))
})

test('renderLine keeps both languages', () => {
  assert.match(renderLine({ zh: '删代码', en: 'Delete code' }), /删代码.*Delete code/)
})
