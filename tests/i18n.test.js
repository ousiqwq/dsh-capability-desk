import * as testLocale from '../dist/client-locale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { zh, en } from '../dist/locales.js'
test('native locale catalogs and client bundle keep every key and placeholder', async () => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  for (const key of Object.keys(zh)) {
    assert.ok(en[key])
    const params = (s) => [...s.matchAll(/\{(p\d+)\}/g)].map((m) => m[1]).sort()
    assert.deepEqual(params(zh[key]), params(en[key]), key)
  }

  let active = 'en',
    disposed = false
  const locale = {
    register: () => () => {
      disposed = true
    },
    getSnapshot: () => ({ active }),
    bind:
      () =>
      (key, p = {}) =>
        (active === 'zh' ? zh[key] : (en[key] ?? key)).replace(/\{(\w+)\}/g, (m, n) =>
          n in p ? String(p[n]) : m,
        ),
  }
  const stop = testLocale.installLocale({ locale })
  const key = Object.keys(zh).find((k) => k.includes('{p0}'))
  const rendered = testLocale.tr(key, { p0: 'example', p1: '2', p2: 'x' })
  active = 'zh'
  assert.ok(testLocale.messageText(rendered).includes('example'))
  assert.equal(testLocale.messageText('Unknown user message'), 'Unknown user message')
  stop()
  assert.equal(disposed, true)
})
