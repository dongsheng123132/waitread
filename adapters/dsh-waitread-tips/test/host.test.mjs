/**
 * Host-half behaviour under a real event stream.
 *
 * Two regressions live here:
 *  1. Tiers were measured from the latest event, so a streaming Turn kept
 *     elapsed under 5s and the line never appeared. Tiers now count from the
 *     moment the Turn started (`start`), while the idle timeout uses `last`.
 *  2. The RPC route was registered through `connection.rpc.handle`, which reads
 *     `owner.webServer` on a context that cannot see it and threw at boot
 *     ("cannot get property webServer without inject"). The route is now mounted
 *     directly on `webServer` and fenced by `connection.admit`.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const stateFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'waitread-')), 'state.json')
process.env.WAITREAD_STATE = stateFile

const { apply, mixWeights } = await import('../index.js')

/** Mount the host half on a fake Cordis context and drive its HTTP route. */
function mount(config) {
  fs.rmSync(stateFile, { force: true }) // every test starts from a clean reading state
  let emit = () => {}
  const routes = []
  const web = {
    effect: (fn) => fn(),
    webServer: { register: (route) => { routes.push(route); return () => {} } },
  }
  const ctx = {
    on(name, fn) { if (name === 'session/event') emit = fn },
    inject(names, fn) {
      assert.deepEqual(names, ['webServer'], 'the route is mounted on webServer')
      fn(web)
    },
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
  }
  apply(ctx, config)
  const route = routes[0]
  assert.ok(route, 'a route is registered')
  return {
    emit: (session, event) => emit(session, event),
    route,
    async call(endpoint, args = {}) {
      const body = JSON.stringify({ type: 'client-request', rpcId: 't', method: endpoint, payload: { args } })
      const req = {
        method: 'POST',
        url: `/wait-tips/${endpoint}`,
        headers: { 'content-type': 'application/json' },
        async *[Symbol.asyncIterator]() { yield Buffer.from(body) },
      }
      let status = 0
      let payload = ''
      const res = { writeHead(s) { status = s }, end(s) { payload = s } }
      await route.handler(req, res)
      return { status, body: payload ? JSON.parse(payload) : null }
    },
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('category mix is a share of output, not a share of entries', () => {
  // 300 ai facts vs 14 philosophy lines: per-entry weighting would drown philosophy.
  const tips = [
    ...Array.from({ length: 300 }, () => ({ cat: 'ai' })),
    ...Array.from({ length: 14 }, () => ({ cat: 'philosophy' })),
    ...Array.from({ length: 62 }, () => ({ cat: 'dsh' })),
  ]
  const weights = mixWeights(tips, { ai: 0.15, philosophy: 0.22, dsh: 0.25 })
  const share = (cat) => tips.filter((t) => t.cat === cat).reduce((s, t) => s + weights[t.cat], 0)
  const total = share('ai') + share('philosophy') + share('dsh')
  assert.ok(Math.abs(share('philosophy') / total - 0.22 / 0.62) < 0.01, 'philosophy keeps its target share')
  assert.ok(Math.abs(share('ai') / total - 0.15 / 0.62) < 0.01, 'the 300-entry category does not dominate')
})

test('route is reachable and reports idle', async () => {
  const host = mount()
  const { status, body } = await host.call('state')
  assert.equal(status, 200)
  assert.equal(body.result.ok, true)
  assert.equal(body.result.value.running, false)
})

test('a streaming turn still reaches tier S after 5s of busy time', async () => {
  const host = mount({ idleMs: 120000 })
  host.emit({ id: 's1' }, { type: 'turn/start' })
  // Every 300ms, like token/step deltas: these must NOT reset the busy clock.
  const pump = setInterval(() => host.emit({ id: 's1' }, { type: 'step/start' }), 300)
  try {
    await wait(3000)
    assert.equal((await host.call('state')).body.result.value.tip, null, 'no line before the 5s threshold')
    await wait(2800)
    const value = (await host.call('state')).body.result.value
    assert.equal(value.running, true)
    assert.equal(value.tier, 'S')
    assert.ok(value.tip && value.tip.id, 'a line is shown')
    assert.ok(value.elapsed >= 5000, `elapsed ${value.elapsed} measured from turn start`)
  } finally {
    clearInterval(pump)
  }
})

test('legacy cheatsheet entries do not rotate in the DSH line', async () => {
  const host = mount() // default config: excludeCats ['legacy']
  host.emit({ id: 's9' }, { type: 'turn/start' })
  await wait(5200)
  const tip = (await host.call('state')).body.result.value.tip
  assert.ok(tip, 'a line is shown')
  assert.notEqual(tip.cat, 'legacy')
})

test('default collection only rotates the curated set', async () => {
  const curated = new Set(JSON.parse(fs.readFileSync(new URL('../data/curated.json', import.meta.url), 'utf8')).ids)
  const host = mount()
  host.emit({ id: 's8' }, { type: 'turn/start' })
  await wait(5200)
  const tip = (await host.call('state')).body.result.value.tip
  assert.ok(tip, 'a line is shown')
  assert.ok(curated.has(tip.id), `picked ${tip.id} outside the curated collection`)
})

test('turn/end retracts the line immediately', async () => {
  const host = mount()
  host.emit({ id: 's2' }, { type: 'turn/start' })
  await wait(20)
  host.emit({ id: 's2' }, { type: 'turn/end' })
  const ended = (await host.call('state')).body.result
  assert.equal(ended.ok, true)
  assert.equal(ended.value.running, false)
})

test('silence longer than idleMs ends the episode', async () => {
  const host = mount({ idleMs: 100 })
  host.emit({ id: 's3' }, { type: 'turn/start' })
  await wait(250)
  assert.equal((await host.call('state')).body.result.value.running, false)
})

test('mute suppresses the line but keeps the session busy', async () => {
  const host = mount()
  await host.call('mute', { muted: true })
  host.emit({ id: 's4' }, { type: 'turn/start' })
  await wait(5200) // past the hidden tier, where a tip would otherwise be chosen
  const value = (await host.call('state')).body.result.value
  assert.equal(value.running, true)
  assert.equal(value.tip, null)
  assert.equal(value.muted, true)
  assert.equal((await host.call('progress')).body.result.value.muted, true)
  await host.call('mute', { muted: false })
})

test('one line per episode: polling does not burn the corpus', async () => {
  const host = mount()
  host.emit({ id: 's5' }, { type: 'turn/start' })
  await wait(5200)
  const first = (await host.call('state')).body.result.value.tip
  const second = (await host.call('state')).body.result.value.tip
  assert.equal(first.id, second.id)
  const progress = (await host.call('progress')).body.result.value
  assert.ok(progress.total > 0)
})

test('a long turn rotates the line inside the same tier', async () => {
  const host = mount({ rotateMs: 300 })
  host.emit({ id: 's7' }, { type: 'turn/start' })
  await wait(5200)
  const first = (await host.call('state')).body.result.value.tip
  await wait(400)
  const second = (await host.call('state')).body.result.value.tip
  assert.ok(first && second)
  assert.notEqual(first.id, second.id, 'the line rotates instead of staying for the whole turn')
})

test('unknown endpoints and non-POST requests are refused', async () => {
  const host = mount()
  const unknown = await host.call('nope')
  assert.equal(unknown.status, 404)
  let status = 0
  const res = { writeHead(s) { status = s }, end() {} }
  await host.route.handler({ method: 'GET', url: '/wait-tips/state', headers: {} }, res)
  assert.equal(status, 405)
})

test('a rejected browser peer gets 401, not tips', async () => {
  fs.rmSync(stateFile, { force: true })
  const routes = []
  const web = { effect: (fn) => fn(), webServer: { register: (r) => { routes.push(r); return () => {} } } }
  apply({
    on() {},
    inject(names, fn) { fn(web) },
    connection: { admit: () => ({ rejection: 401 }) },
  }, {})
  const body = JSON.stringify({ type: 'client-request', rpcId: 't', method: 'state', payload: { args: {} } })
  const req = { method: 'POST', url: '/wait-tips/state', headers: {}, async *[Symbol.asyncIterator]() { yield Buffer.from(body) } }
  let status = 0
  const res = { writeHead(s) { status = s }, end() {} }
  await routes[0].handler(req, res)
  assert.equal(status, 401)
})
