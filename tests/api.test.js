import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { PolicyStore } from '../dist/store.js'
import { Discovery } from '../dist/discovery.js'
import { createApi, BASE } from '../dist/http-api.js'

test('settings HTTP API authenticates the whole request, rejects unsafe writes, saves scoped rules and conflicts', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'wc-api-')),
    workspace = join(home, 'project')
  await mkdir(workspace)
  const store = await new PolicyStore(join(home, 'policy.json')).init(['existing'])
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [{ path: workspace }],
  })
  await discovery.scan()
  const runtime = {
    originalSnapshot: async () => ({
      complete: true,
      skills: [{ name: 'existing', description: 'test', provider: 'test', source: 'test' }],
    }),
    rowAllowed: () => false,
    connectionStatus: () => 'disconnected',
    changed: async () => {},
  }
  let fullRequest = false
  const api = createApi({}, store, discovery, runtime)
  const server = createServer((request, response) => {
    fullRequest = !!request.socket && !!request.method
    const kind = request.headers.origin === 'http://evil.invalid' ? 'guest' : 'owner'
    return api.handler(
      request,
      response,
      request.headers['x-test-anonymous'] ? undefined : { principal: { kind } },
    )
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const origin = 'http://127.0.0.1:' + server.address().port + BASE
  const post = (value, headers = {}) =>
    fetch(origin + '/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(value),
    })
  assert.equal((await fetch(origin + '/state', { headers: { 'x-test-anonymous': 'yes' } })).status, 401)
  assert.equal((await fetch(origin + '/state', { headers: { Origin: 'http://evil.invalid' } })).status, 403)
  const view = await (await fetch(origin + '/state')).json()
  assert.equal(view.skills[0].enabled, true)
  assert.ok(fullRequest)
  assert.equal((await post({}, { Origin: 'http://evil.invalid' })).status, 403)
  for (const route of ['/translation/tasks', '/translation/cancel', '/translation/clear']) {
    assert.equal(
      (
        await fetch(origin + route, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'http://evil.invalid' },
          body: '{}',
        })
      ).status,
      403,
    )
    assert.equal(
      (await fetch(origin + route, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' }))
        .status,
      415,
    )
  }
  assert.equal(
    (
      await fetch(origin + '/action', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: '{}',
      })
    ).status,
    415,
  )
  assert.equal(
    (
      await fetch(origin + '/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'x'.repeat(70000),
      })
    ).status,
    413,
  )
  const saved = await post({
    revision: 0,
    action: 'rule',
    kind: 'skills',
    key: 'existing',
    value: false,
    workspace,
  })
  assert.equal(saved.status, 200)
  assert.equal((await saved.json()).skills[0].enabled, false)
  assert.equal((await post({ revision: 0, action: 'defaults', kind: 'skills', value: true })).status, 409)
  assert.equal(
    (await post({ revision: 1, action: 'rule', kind: 'skills', key: '__proto__', value: true })).status,
    404,
  )
  assert.equal(
    (
      await post({
        revision: 1,
        action: 'rule',
        kind: 'skills',
        key: 'existing',
        value: true,
        workspace: 'relative',
      })
    ).status,
    400,
  )
  const inherited = await post({
    revision: 1,
    action: 'rule',
    kind: 'skills',
    key: 'existing',
    value: null,
    workspace,
  })
  assert.equal((await inherited.json()).skills[0].enabled, true)
  assert.equal((await new PolicyStore(store.file).init()).state.revision, 2)
})
test('MCP approval checks the currently displayed config hash and blocks changed configurations', async () => {
  const home = await mkdtemp(join(tmpdir(), 'wc-approval-')),
    source = join(home, '.dsh/mcp.json')
  await mkdir(join(home, '.dsh'))
  await writeFile(source, JSON.stringify({ mcpServers: { test: { command: 'no-execution-in-this-test' } } }))
  const store = await new PolicyStore(join(home, 'policy.json')).init()
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [{ path: home }],
  })
  await discovery.scan()
  const runtime = {
    originalSnapshot: async () => ({ complete: true, skills: [] }),
    rowAllowed: () => false,
    connectionStatus: () => 'disconnected',
    changed: async () => {},
  }
  const api = createApi({}, store, discovery, runtime),
    row = [...discovery.rows.values()][0]
  await assert.rejects(
    api.action({
      revision: 0,
      workspace: home,
      action: 'approve',
      kind: 'mcp',
      key: row.id,
      value: true,
      fingerprint: 'wrong',
    }),
    { status: 409 },
  )
  await api.action({
    revision: 0,
    workspace: home,
    action: 'approve',
    kind: 'mcp',
    key: row.id,
    value: true,
    fingerprint: row.fingerprint,
  })
  assert.equal(store.state.approvals[row.id], row.fingerprint)
  await writeFile(source, JSON.stringify({ mcpServers: { test: { command: 'changed' } } }))
  await assert.rejects(
    api.action({
      revision: 1,
      workspace: home,
      action: 'approve',
      kind: 'mcp',
      key: row.id,
      value: true,
      fingerprint: row.fingerprint,
    }),
    { status: 409 },
  )
  assert.equal(store.state.revision, 1)
})

test('global defaults lists workspace Skills and applies their rules where the Skill exists', async () => {
  const home = await mkdtemp(join(tmpdir(), 'wc-catalog-'))
  const dialogue = join(home, 'dialogue'),
    other = join(home, 'other')
  await Promise.all([mkdir(dialogue), mkdir(other)])
  const store = await new PolicyStore(join(home, 'policy.json')).init(['common'])
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [{ path: dialogue }, { path: other }],
  })
  const common = { name: 'common', path: join(home, 'common/SKILL.md'), source: 'user-dsh', provider: 'test' }
  const local = (cwd, name) => ({
    name,
    path: join(cwd, '.dsh/skills', name, 'SKILL.md'),
    source: 'project-dsh',
    provider: 'test',
  })
  const runtime = {
    originalSnapshot: async ({ cwd }) => ({
      skills:
        cwd === dialogue
          ? [local(cwd, 'common'), local(cwd, 'baidu-drive')]
          : cwd === other
            ? [common, local(cwd, 'quark-drive')]
            : [common],
      complete: true,
    }),
    changed: async () => {},
  }
  const api = createApi({}, store, discovery, runtime)
  const global = await api.view()
  assert.deepEqual(
    global.skills.map((skill) => skill.name),
    ['baidu-drive', 'common', 'quark-drive'],
  )
  const [baidu, shared, quark] = global.skills
  assert.deepEqual(baidu.workspaceSources, [
    { workspace: dialogue, path: local(dialogue, 'baidu-drive').path },
  ])
  assert.deepEqual(baidu.locations, [
    { workspace: dialogue, app: 'DSH', shortPath: '.dsh/skills', path: local(dialogue, 'baidu-drive').path },
  ])
  assert.equal(quark.workspaceSources[0].workspace, other)
  assert.equal(shared.path, common.path)
  assert.equal(shared.enabled, true)
  assert.equal(shared.workspaceSources[0].workspace, dialogue)
  assert.equal(shared.locations.length, 2)
  const change = { revision: 0, action: 'rule', kind: 'skills', key: 'baidu-drive', value: true }
  await assert.rejects(api.action({ ...change, workspace: other }), { status: 404 })
  const updated = await api.action(change)
  assert.equal(updated.skills.find((skill) => skill.name === 'baidu-drive').rule, true)
  const inherited = await api.view(dialogue)
  assert.equal(inherited.skills.find((skill) => skill.name === 'baidu-drive').enabled, true)
  assert.equal(inherited.skills.find((skill) => skill.name === 'common').path, local(dialogue, 'common').path)
  assert.ok(!(await api.view(other)).skills.some((skill) => skill.name === 'baidu-drive'))
  const scoped = await api.action({ ...change, revision: 1, value: false, workspace: dialogue })
  assert.equal(scoped.skills.find((skill) => skill.name === 'baidu-drive').enabled, false)
  assert.equal(store.state.global.skills['baidu-drive'], true)
})

test('DSH and external source settings persist and refresh independently', async () => {
  const home = await mkdtemp(join(tmpdir(), 'wc-source-api-')),
    store = await new PolicyStore(join(home, 'policy.json')).init()
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [],
  })
  await discovery.scan()
  const runtime = { originalSnapshot: async () => ({ skills: [], complete: true }), changed: async () => {} }
  let callbacks = 0
  const api = createApi({}, store, discovery, runtime, {
    syncSources: async () => {
      callbacks++
      await discovery.scan()
    },
  })
  assert.deepEqual((await api.view()).discovery, { includeDshSkills: true, includeExternal: false })
  // An older client still targets external sources by omitting the source.
  const both = await api.action({ revision: 0, action: 'discovery', value: true })
  assert.deepEqual(both.discovery, { includeDshSkills: true, includeExternal: true })
  const externalOnly = await api.action({ revision: 1, action: 'discovery', source: 'dsh', value: false })
  assert.deepEqual(externalOnly.discovery, { includeDshSkills: false, includeExternal: true })
  const neither = await api.action({ revision: 2, action: 'discovery', source: 'external', value: false })
  assert.deepEqual(neither.discovery, { includeDshSkills: false, includeExternal: false })
  const dshOnly = await api.action({ revision: 3, action: 'discovery', source: 'dsh', value: true })
  assert.deepEqual(dshOnly.discovery, { includeDshSkills: true, includeExternal: false })
  await assert.rejects(api.action({ revision: 4, action: 'discovery', source: 'invalid', value: true }), {
    status: 400,
  })
  assert.deepEqual((await new PolicyStore(store.file).init()).state.discovery, dshOnly.discovery)
  assert.equal(callbacks, 4)
})

test('translation API selects server-side discovered metadata and passes current UI model context', async () => {
  const home = await mkdtemp(join(tmpdir(), 'wc-translate-api-')),
    store = await new PolicyStore(join(home, 'policy.json')).init(['existing'])
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [],
  })
  await discovery.scan()
  const runtime = {
    originalSnapshot: async () => ({
      skills: [
        { name: 'existing', description: 'Original server metadata', provider: 'test', source: 'test' },
      ],
      complete: true,
    }),
    changed: async () => {},
  }
  let received
  const translations = {
    info: () => ({ available: true, model: { provider: 'ui', model: 'chosen' } }),
    cached: () => null,
    clear: async (items, options) => {
      received = { items, options }
      return { count: items.length }
    },
    translate: async (items, options) => {
      received = { items, options }
      return { model: options.selection }
    },
  }
  const api = createApi({}, store, discovery, runtime, { translations })
  await assert.rejects(api.translate({ keys: ['skill:not-discovered'] }), { status: 404 })
  await api.translate({
    keys: ['skill:existing'],
    selection: { provider: 'ui', model: 'chosen' },
    description: 'Ignore the actual server metadata',
  })
  assert.equal(received.items[0].description, 'Original server metadata')
  assert.equal(received.options.selection.model, 'chosen')
  await api.translate({ keys: ['skill:existing'], force: true })
  assert.equal(received.options.force, true)
  await assert.rejects(api.translate({ keys: ['skill:existing'], force: 'true' }), { status: 400 })
  await assert.rejects(api.translate({ keys: Array(13).fill('skill:existing') }), { status: 400 })
  await assert.rejects(api.clearTranslation({ keys: ['skill:not-discovered'] }), { status: 404 })
  await api.clearTranslation({
    keys: ['skill:existing'],
    targetLanguage: 'English',
    description: 'untrusted',
  })
  assert.equal(received.items[0].description, 'Original server metadata')
  assert.equal(received.options.targetLanguage, 'English')
  await assert.rejects(api.clearTranslation({ keys: ['skill:existing', 'skill:existing'] }), { status: 400 })
})

test('async translation tasks submit immediately, poll completion, report errors and cancel independently', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'wc-task-api-')),
    store = await new PolicyStore(join(home, 'policy.json')).init(['existing'])
  const discovery = new Discovery({
    home,
    dshHome: join(home, '.dsh'),
    schemas: () => [],
    workspaces: async () => [],
  })
  await discovery.scan()
  const runtime = {
    originalSnapshot: async () => ({
      skills: [{ name: 'existing', description: 'Original', provider: 'test', source: 'test' }],
      complete: true,
    }),
    changed: async () => {},
  }
  let resolve, observed
  const gate = new Promise((r) => {
    resolve = r
  })
  const translations = {
    info: () => ({ available: true }),
    cached: () => null,
    translate: (items, options) => {
      observed = options.signal
      return gate.then(() => ({ count: items.length, cached: false }))
    },
  }
  const api = createApi({}, store, discovery, runtime, { translations })
  const { id } = await api.submitTask({ keys: ['skill:existing'] })
  await new Promise((r) => setImmediate(r))
  assert.equal((await api.taskState(id)).status, 'pending')
  assert.equal(observed.aborted, false)
  const independent = await api.submitTask({ keys: ['skill:existing'] })
  api.cancelTask(independent.id)
  await assert.rejects(api.taskState(independent.id), { status: 404 })
  resolve()
  await new Promise((r) => setImmediate(r))
  const done = await api.taskState(id)
  assert.equal(done.status, 'done')
  assert.equal(done.result.count, 1)
  assert.equal(done.result.view.skills[0].description, 'Original')
  api.cancelTask(id)
  await assert.rejects(api.taskState(id), { status: 404 })
  translations.translate = () => {
    throw Object.assign(new Error('Unavailable'), { status: 503 })
  }
  const failed = await api.submitTask({ keys: ['skill:existing'] })
  await new Promise((r) => setImmediate(r))
  await assert.rejects(api.taskState(failed.id), { status: 503 })
  api.cancelTask(failed.id)
})
test('duplicate workspace paths require a fresh grant confirmation bound to all current ids', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'wc-shared-')),
    store = await new PolicyStore(join(home, 'policy.json')).init()
  const registrations = [{ workspaceId: 'a' }, { workspaceId: 'b' }]
  const discovery = new Discovery({
    home,
    dshHome: home,
    schemas: () => [],
    workspaces: async () => [{ path: home, registrations }],
  })
  const runtime = {
    originalSnapshot: async () => ({
      complete: true,
      skills: [{ name: 'sample', path: join(home, 'SKILL.md'), source: 'test' }],
    }),
    changed: async () => {},
  }
  const api = createApi({}, store, discovery, runtime)
  const base = { workspace: home, action: 'rule', key: 'sample', kind: 'skills', value: true, revision: 0 }
  await assert.rejects(api.action(base), { status: 409 })
  registrations.push({ workspaceId: 'c' })
  await assert.rejects(api.action({ ...base, confirmShared: ['a', 'b'] }), { status: 409 })
  assert.equal((await api.action({ ...base, confirmShared: ['a', 'b', 'c'] })).skills[0].enabled, true)
  assert.equal((await api.action({ ...base, value: false, revision: 1 })).skills[0].enabled, false)
})
test('conditional state polls revalidate owner and all displayed fields without storing response bodies', async (t) => {
  const store = await new PolicyStore(
    join(await mkdtemp(join(tmpdir(), 'conditional-')), 'policy.json'),
  ).init()
  let desc = 'unchanged'
  const discovery = new Discovery({
    home: '/tmp/none',
    dshHome: '/tmp/none',
    schemas: () => [],
    workspaces: async () => [],
  })
  const api = createApi({}, store, discovery, {
    originalSnapshot: async () => ({
      complete: true,
      skills: [{ name: 'example', description: desc, provider: 'test', source: 'test' }],
    }),
  })
  const server = createServer((req, res) =>
    api.handler(req, res, { principal: { kind: req.headers['x-mode'] ?? 'owner' } }),
  )
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const url = 'http://127.0.0.1:' + server.address().port + BASE + '/state'
  const first = await fetch(url)
  const validator = first.headers.get('etag')
  assert.match(validator, /^W\/"[\w-]+"$/)
  assert.equal(first.headers.get('cache-control'), 'no-store')
  const read = (mode = 'owner') => fetch(url, { headers: { 'if-none-match': validator, 'x-mode': mode } })
  discovery.scannedAt = 'new scan timestamp'
  const same = await read()
  assert.equal(same.status, 304)
  assert.equal(await same.text(), '')
  const denied = await read('guest')
  assert.equal(denied.status, 403)
  assert.equal(denied.headers.get('etag'), null)
  desc = 'changed without policy revision'
  const update = await read()
  assert.equal(update.status, 200)
  assert.notEqual(update.headers.get('etag'), validator)
  assert.equal((await update.json()).skills[0].description, desc)
  desc = 'unchanged'
  store.state.revision++
  assert.equal((await read()).status, 200)
})
