/** Smoke-test the browser half without a browser: run the module loader in a VM. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const TIP = { id: 'abc123', zh: '删代码比写代码更能提升系统质量', en: 'Deleting code improves system quality', cat: 'craft', tier: 'S', booklet: null }

function load() {
  let def = null
  const sandbox = { window: { __ModuleLoader__: { load(d) { def = d } } } }
  vm.runInNewContext(source, sandbox)
  return def
}

test('client registers above the composer card under the package name', () => {
  const def = load()
  assert.equal(def.id, 'dsh-wait-tips')

  let useStateCall = 0
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    // first hook = the tip, the rest = open / meta
    useState: (init) => (useStateCall++ === 0 ? [TIP, () => {}] : [typeof init === 'function' ? init() : init, () => {}]),
    useEffect: () => {},
  }
  const mod = def.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected import: ${name}`)
  })
  // The array comes from another VM realm, so compare members, not prototypes.
  assert.equal(mod.inject.length, 1)
  assert.equal(mod.inject[0], 'slots')

  let registration = null
  mod.apply({
    slots: {
      inject(name, run) { assert.equal(name, 'conversation.input.dock'); run() },
      register(options, component) { registration = { options, component }; return () => {} },
    },
  })
  assert.equal(registration.options.name, 'conversation.input.dock')
  assert.equal(registration.options.id, 'dsh-wait-tips')
})

test('the rendered line carries the Chinese tip even when the app locale is en', () => {
  const def = load()
  let useStateCall = 0
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    // first hook = the tip, the rest = open / meta
    useState: (init) => (useStateCall++ === 0 ? [TIP, () => {}] : [typeof init === 'function' ? init() : init, () => {}]),
    useEffect: () => {},
  }
  const mod = def.factory((name) => (name === 'react' ? React : null))
  let registration = null
  mod.apply({ slots: { inject: (_n, run) => run(), register: (o, c) => { registration = { o, c }; return () => {} } } })
  const tree = registration.c()
  const row = Array.isArray(tree) ? tree[0] : tree
  assert.equal(row.type, 'div')
  const text = JSON.stringify(tree)
  // The app runs with --lang=en-US; the line must still read in Chinese.
  assert.match(text, /删代码比写代码更能提升系统质量/)
  assert.match(text, /等待中 · 读一句/)
  assert.match(text, /dwt-root/)
})

test('a tip without Chinese falls back to English', () => {
  const def = load()
  const enOnly = { ...TIP, zh: '' , en: 'Deleting code improves system quality' }
  let useStateCall = 0
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (init) => (useStateCall++ === 0 ? [enOnly, () => {}] : [typeof init === 'function' ? init() : init, () => {}]),
    useEffect: () => {},
  }
  const mod = def.factory((name) => (name === 'react' ? React : null))
  let registration = null
  mod.apply({ slots: { inject: (_n, run) => run(), register: (o, c) => { registration = { o, c }; return () => {} } } })
  const text = JSON.stringify(registration.c())
  assert.match(text, /Deleting code improves system quality/)
  assert.match(text, /While you wait/)
})

test('idle renders nothing', () => {
  const def = load()
  const React = { createElement: () => ({}), useState: () => [null, () => {}], useEffect: () => {} }
  const mod = def.factory(() => React)
  let registration = null
  mod.apply({ slots: { inject: (_n, run) => run(), register: (o, c) => { registration = { o, c }; return () => {} } } })
  assert.equal(registration.c(), null)
})
