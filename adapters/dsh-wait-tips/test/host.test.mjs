/**
 * Host-half behaviour under a real event stream.
 *
 * The regression this file exists for: a streaming Turn emits `session/event`
 * every few hundred ms. When `since` was refreshed on every event, elapsed time
 * never reached the 5s threshold and the line never rendered — the plugin looked
 * "installed but silent". Tiers must be measured from the moment the Turn starts.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const stateFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'waitread-')), 'state.json')
process.env.WAITREAD_STATE = stateFile

const { apply } = await import('../index.js')

/** Mount the host half on a fake Cordis context and return the RPC face. */
function mount(config) {
  fs.rmSync(stateFile, { force: true }) // every test starts from a clean reading state
  let emit = () => {}
  let rpc = null
  const ctx = {
    on(name, fn) { if (name === 'session/event') emit = fn },
    inject(names, fn) {
      assert.deepEqual(names, ['connection'])
      fn({ connection: { rpc: { handle(_channel, handler) { rpc = handler } } } })
    },
  }
  apply(ctx, config)
  return {
    emit: (session, event) => emit(session, event),
    call: (endpoint, args = {}) => rpc(endpoint, { args }),
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('idle: nothing is advertised', () => {
  const host = mount()
  assert.deepEqual(host.call('state'), { ok: true, value: { running: false } })
})

test('a streaming turn still reaches tier S after 5s of busy time', async () => {
  const host = mount({ idleMs: 120000 })
  host.emit({ id: 's1' }, { type: 'turn/start' })
  // Every 300ms, like token/step deltas: these must NOT reset the busy clock.
  const pump = setInterval(() => host.emit({ id: 's1' }, { type: 'step/start' }), 300)
  try {
    await wait(3000)
    assert.equal(host.call('state').value.tip, null, 'no line before the 5s threshold')
    await wait(2800)
    const value = host.call('state').value
    assert.equal(value.running, true)
    assert.equal(value.tier, 'S')
    assert.ok(value.tip && value.tip.id, 'a line is shown')
    assert.ok(value.elapsed >= 5000, `elapsed ${value.elapsed} measured from turn start`)
  } finally {
    clearInterval(pump)
  }
})

test('turn/end retracts the line immediately', async () => {
  const host = mount()
  host.emit({ id: 's2' }, { type: 'turn/start' })
  await wait(20)
  host.emit({ id: 's2' }, { type: 'turn/end' })
  assert.deepEqual(host.call('state'), { ok: true, value: { running: false } })
})

test('silence longer than idleMs ends the episode', async () => {
  const host = mount({ idleMs: 100 })
  host.emit({ id: 's3' }, { type: 'turn/start' })
  await wait(250)
  assert.equal(host.call('state').value.running, false)
})

test('mute suppresses the line but keeps the session busy', async () => {
  const host = mount()
  host.call('mute', { muted: true })
  host.emit({ id: 's4' }, { type: 'turn/start' })
  await wait(5200) // past the hidden tier, where a tip would otherwise be chosen
  const value = host.call('state').value
  assert.equal(value.running, true)
  assert.equal(value.tip, null)
  assert.equal(value.muted, true)
  const progress = host.call('progress').value
  assert.equal(progress.muted, true)
  host.call('mute', { muted: false })
})

test('one line per episode: polling does not burn the corpus', async () => {
  const host = mount()
  host.emit({ id: 's5' }, { type: 'turn/start' })
  await wait(5200)
  const first = host.call('state').value.tip
  const second = host.call('state').value.tip
  assert.equal(first.id, second.id)
})
