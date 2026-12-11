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

test('client registers into the composer dock under the package name', () => {
  const def = load()
  assert.equal(def.id, 'dsh-wait-tips')

  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: () => [TIP, () => {}],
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
      inject(name, run) { assert.equal(name, 'conversation.composer.dock'); run() },
      register(options, component) { registration = { options, component }; return () => {} },
    },
  })
  assert.equal(registration.options.name, 'conversation.composer.dock')
  assert.equal(registration.options.id, 'dsh-wait-tips')
})

test('the rendered line carries the tip and no layout chrome', () => {
  const def = load()
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: () => [TIP, () => {}],
    useEffect: () => {},
  }
  const mod = def.factory((name) => (name === 'react' ? React : null))
  let registration = null
  mod.apply({ slots: { inject: (_n, run) => run(), register: (o, c) => { registration = { o, c }; return () => {} } } })
  const tree = registration.c()
  assert.equal(tree.type, 'div')
  const text = JSON.stringify(tree)
  assert.match(text, /Deleting code improves system quality/)
  assert.match(text, /dwt-root/)
})

test('idle renders nothing', () => {
  const def = load()
  const React = { createElement: () => ({}), useState: () => [null, () => {}], useEffect: () => {} }
  const mod = def.factory(() => React)
  let registration = null
  mod.apply({ slots: { inject: (_n, run) => run(), register: (o, c) => { registration = { o, c }; return () => {} } } })
  assert.equal(registration.c(), null)
})
