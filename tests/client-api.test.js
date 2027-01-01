import assert from 'node:assert/strict'
import { test } from 'node:test'
import { request, requestState, AccessUnavailable } from '../dist/client-api.js'

test('host admission replies in plain text do not leak a parser error and revoke the current view', async (t) => {
  for (const status of [401, 403, 503]) {
    const stub = t.mock.method(
      globalThis,
      'fetch',
      async () => new Response('private raw response', { status }),
    )
    for (const op of [
      () => request('/action', {}),
      () => requestState(new URLSearchParams(), new AbortController().signal, 'W/"old"'),
    ]) {
      await assert.rejects(
        op(),
        (e) =>
          e instanceof AccessUnavailable &&
          !e.message.includes('private raw response') &&
          !e.message.includes('SyntaxError'),
      )
    }
    stub.mock.restore()
  }
})
test('host empty 404, malformed JSON and server-side policy messages are kept distinct', async (t) => {
  const queue = [
    new Response(null, { status: 404 }),
    new Response('truncated', { headers: { 'content-type': 'application/json' } }),
    Response.json({ error: 'policy conflict' }, { status: 409 }),
    Response.json({ error: 'model unavailable' }, { status: 503 }),
  ]
  t.mock.method(globalThis, 'fetch', async () => queue.shift())
  for (const pattern of [/请刷新后重试/, /请刷新后重试/, /policy conflict/, /model unavailable/]) {
    await assert.rejects(
      request('/action', {}),
      (e) => !(e instanceof AccessUnavailable) && pattern.test(e.message),
    )
  }
})
