import { mountExecutor, executeTool } from './harness-tools.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Context, symbols } from '@deepseek-ai/cordis'
import SkillRegistry from '@deepseek-ai/dsh-skill'
import ToolRuntime, { defineTool } from '@deepseek-ai/dsh-tools'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import McpResources from '@deepseek-ai/dsh-mcp-resources'
import mcpClient from '@deepseek-ai/dsh-mcp-client/package.json' with { type: 'json' }
import { createScope } from '@deepseek-ai/dsh-scope'
import { createRuntime } from '../dist/runtime.js'
import { emptyPolicy } from '../dist/policy.js'
import { Discovery } from '../dist/discovery.js'
import { createApi } from '../dist/http-api.js'
import { installLegacySkillPolicy } from './legacy-skill-policy.js'

export async function fixture(t) {
  const ctx = new Context()
  await ctx.plugin((await import('@deepseek-ai/dsh-session-data-persisted')).default)
  if (SystemPrompt.inject?.includes('sessionProjections')) {
    await ctx.plugin((await import('@deepseek-ai/dsh-session-projection')).default).await()
  }
  await ctx.plugin(SystemPrompt, {}).await()
  await ctx.plugin(ToolRuntime, {}).await()
  await mountExecutor(ctx)
  await ctx.plugin(SkillRegistry).await()
  await ctx.plugin(McpResources).await()
  const store = { state: emptyPolicy() },
    agents = []
  ctx.provide('agents')
  ctx.set('agents', { list: () => agents })
  const discovery = new Discovery({
    home: '/tmp/none',
    dshHome: '/tmp/none',
    schemas: () => runtime.originalSchemas(),
    workspaces: async () => [{ path: '/tmp/a' }, { path: '/tmp/b' }],
  })
  let runtime
  const plugin = ctx.plugin({
    name: 'test-policy',
    inject: ['skills', 'tools', 'agents'],
    async apply(child) {
      runtime = createRuntime(child, store, discovery)
    },
  })
  await plugin.await()
  t.after(async () => {
    await ctx.fiber.dispose()
  })
  const agent = (cwd = '/tmp/a', parent) => {
    const value = { session: { header: { cwd }, id: cwd } }
    const scoped = createScope(plugin.ctx, value, parent ? { parent } : undefined)
    value.ctx = scoped.ctx
    agents.push(value)
    return value
  }
  let id = 0
  const execute = (name, args = {}, agent) =>
    executeTool(ctx, {
      name,
      arguments: args,
      agent,
      signal: new AbortController().signal,
      callId: 'test-' + ++id,
    })
  return {
    ctx,
    store,
    discovery,
    get runtime() {
      return runtime
    },
    plugin,
    agent,
    execute,
  }
}
test('unloading restores raw Skill methods and disabled bodies without leaving policy wrappers', async (t) => {
  const f = await fixture(t)
  f.ctx.skills.register({
    name: 'disabled-example',
    description: 'Disabled',
    content: 'BODY',
    source: 'test',
  })
  assert.equal((await f.ctx.skills.snapshot()).skills.length, 0)
  assert.equal(await f.ctx.skills.get('disabled-example'), undefined)
  await f.plugin.dispose()
  assert.equal(
    (await f.ctx.skills.snapshot()).skills.length,
    1,
    'An unloaded policy must not hide the native catalog',
  )
  assert.equal((await f.ctx.skills.get('disabled-example')).content, 'BODY')
  const raw = f.ctx.skills[symbols.original]
  assert.equal(Object.hasOwn(raw, 'snapshot'), false, 'Restore the original prototype method descriptor')
  assert.equal(Object.hasOwn(raw, 'get'), false)
})
test('live upgrade removes frozen v1.2.1 policy wrappers without reviving disabled Skills', async (t) => {
  const f = await fixture(t)
  await f.plugin.dispose()
  f.ctx.skills.register({
    name: 'legacy-hidden',
    description: 'Hidden by the old policy',
    content: 'BODY',
    source: 'test',
  })
  const oldStore = { state: emptyPolicy() }
  const legacy = f.ctx.plugin({
    name: 'frozen-legacy-policy',
    inject: ['skills'],
    apply(child) {
      installLegacySkillPolicy(child, oldStore)
    },
  })
  await legacy.await()
  await legacy.dispose()
  assert.equal(
    (await f.ctx.skills.snapshot()).skills.length,
    0,
    'Reproduce the legacy wrapper leak before upgrading',
  )
  let current
  const upgrade = f.ctx.plugin({
    name: 'upgraded-policy',
    inject: ['skills', 'tools', 'agents'],
    apply(child) {
      current = createRuntime(child, f.store, f.discovery)
    },
  })
  await upgrade.await()
  assert.deepEqual(
    (await current.originalSnapshot()).skills.map((item) => item.name),
    ['legacy-hidden'],
  )
  assert.equal((await f.ctx.skills.list()).length, 0, 'Recover the catalog without enabling disabled Skills')
  assert.equal(await f.ctx.skills.get('legacy-hidden'), undefined)
  f.store.state.global.skills['legacy-hidden'] = true
  assert.equal(
    (await f.ctx.skills.get('legacy-hidden')).content,
    'BODY',
    'Current policy wins over the stale legacy store',
  )
  await upgrade.dispose()
  assert.equal(Object.hasOwn(f.ctx.skills[symbols.original], 'snapshot'), false)
  assert.equal((await f.ctx.skills.snapshot()).skills.length, 1)
})
test('policy teardown preserves unrelated Skill hooks and their original descriptors', async (t) => {
  const f = await fixture(t)
  await f.plugin.dispose()
  const raw = f.ctx.skills[symbols.original],
    native = raw.snapshot
  const custom = async function (options) {
    return { ...(await native.call(this, options)), customHook: true }
  }
  const descriptor = { value: custom, writable: true, enumerable: false, configurable: true }
  Object.defineProperty(raw, 'snapshot', descriptor)
  let current
  const owner = f.ctx.plugin({
    name: 'policy-with-other-hook',
    inject: ['skills', 'tools', 'agents'],
    apply(child) {
      current = createRuntime(child, f.store, f.discovery)
    },
  })
  await owner.await()
  assert.equal((await current.originalSnapshot()).customHook, true)
  await owner.dispose()
  assert.deepEqual(Object.getOwnPropertyDescriptor(raw, 'snapshot'), descriptor)
})
test('repeated hot reloads preserve disabled Skill and MCP management rows and current policy enforcement', async (t) => {
  const f = await fixture(t)
  for (const name of ['enabled-example', 'disabled-example'])
    f.ctx.skills.register({ name, description: name, content: name, source: 'test' })
  f.store.state.global.skills['enabled-example'] = true
  let calls = 0
  for (const name of ['enabled', 'disabled']) {
    const id = 'native:' + name
    f.discovery.rows.set(id, { id, name, namespace: name, native: true, workspace: '', source: 'native' })
    f.ctx.tools.register(
      defineTool({
        name: 'mcp__' + name + '__ping',
        description: name,
        parameters: {},
        output: {
          schema: { type: 'json' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
        },
        execute: async () => {
          calls++
          return true
        },
      }),
    )
  }
  f.store.state.global.mcp['native:enabled'] = true
  for (let round = 0; round < 4; round++) {
    const api = createApi({}, f.store, f.discovery, f.runtime)
    const view = await api.view()
    assert.deepEqual(
      view.skills.map((item) => item.name),
      ['disabled-example', 'enabled-example'],
      'Disabled Skills must remain manageable after reload ' + round,
    )
    assert.deepEqual(
      view.skills.map((item) => item.enabled),
      [false, true],
    )
    assert.equal(view.mcp.length, 2, 'Disabled MCP must remain manageable')
    assert.equal(view.mcp.find((item) => item.name === 'disabled').enabled, false)
    assert.deepEqual(
      (await f.ctx.skills.list()).map((item) => item.name),
      ['enabled-example'],
    )
    assert.equal(await f.ctx.skills.get('disabled-example'), undefined)
    const before = calls
    assert.equal((await f.execute('mcp__enabled__ping')).isError, false)
    assert.equal((await f.execute('mcp__disabled__ping')).isError, true)
    assert.equal(calls, before + 1)
    await f.plugin.restart()
  }
  f.store.state.global.skills['disabled-example'] = true
  f.store.state.global.mcp['native:disabled'] = true
  await f.runtime.changed()
  assert.equal((await f.ctx.skills.get('disabled-example')).content, 'disabled-example')
  assert.equal((await f.execute('mcp__disabled__ping')).isError, false)
})
test('real SkillRegistry blocks list and body loading, honors workspace and parent scope, restores on teardown', async (t) => {
  const f = await fixture(t)
  f.ctx.skills.register({ name: 'example', description: 'Example skill', content: 'BODY', source: 'test' })
  assert.equal((await f.ctx.skills.list()).length, 0)
  assert.equal(await f.ctx.skills.get('example'), undefined)
  assert.equal((await f.runtime.originalSnapshot()).skills.length, 1)
  f.store.state.global.skills.example = true
  assert.equal((await f.ctx.skills.get('example')).content, 'BODY')
  const a = f.agent(),
    child = f.agent('/tmp/b', a)
  f.store.state.workspaces['/tmp/a'] = { skills: { example: false }, mcp: {} }
  assert.equal(await a.ctx.skills.get('example'), undefined)
  assert.equal(await child.ctx.skills.get('example', { cwd: '/tmp/b' }), undefined)
  assert.equal((await f.ctx.skills.list({ scope: a, cwd: '/tmp/b' })).length, 0)
  await f.plugin.dispose()
  assert.equal((await f.ctx.skills.get('example')).content, 'BODY')
})
test('real ToolRuntime guards block MCP and resources, allow ordinary tools, and update without restart', async (t) => {
  const f = await fixture(t)
  let calls = 0
  const row = {
    id: 'native:test',
    name: 'test',
    namespace: 'test',
    native: true,
    source: 'native',
    workspace: '',
  }
  f.discovery.rows.set(row.id, row)
  const register = (name) =>
    f.ctx.tools.register(
      defineTool({
        name,
        description: name,
        parameters: {},
        output: {
          schema: { type: 'json' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
        },
        execute: async () => {
          calls++
          return { ok: true }
        },
      }),
    )
  register('mcp__test__ping')
  register('ordinary')
  const ordinary = await f.execute('ordinary')
  assert.equal(ordinary.isError, false, JSON.stringify(ordinary))
  const before = calls
  assert.equal((await f.execute('mcp__test__ping')).isError, true)
  assert.equal(calls, before)
  f.store.state.global.mcp[row.id] = true
  assert.equal((await f.execute('mcp__test__ping')).isError, false)
  const a = f.agent()
  f.store.state.workspaces['/tmp/a'] = { skills: {}, mcp: { [row.id]: false } }
  await f.runtime.changed()
  assert.equal(
    f.ctx.tools.getAll(a).some((tool) => tool.name === 'mcp__test__ping'),
    false,
  )
  assert.equal((await f.execute('mcp__test__ping', {}, a)).isError, true)
  register('mcp__test__new')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(
    f.ctx.tools.getAll(a).some((tool) => tool.name === 'mcp__test__new'),
    false,
  )
  f.store.state.workspaces['/tmp/a'].mcp[row.id] = true
  await f.runtime.changed()
  assert.equal((await f.execute('mcp__test__new', {}, a)).isError, false)
  f.ctx.mcpResources.register('test', {
    request: async () => {
      calls++
      return { resources: [] }
    },
  })
  f.store.state.workspaces['/tmp/a'].mcp[row.id] = false
  const count = calls
  assert.equal((await f.execute('list_mcp_resources', { server: 'test' }, a)).isError, true)
  assert.equal(calls, count)
  assert.equal((await f.execute('list_mcp_resources', { server: 'test' })).isError, false)
})
test('system prompt hides disabled MCP schemas, instructions and resource names, preserving persona', async (t) => {
  const f = await fixture(t),
    row = { id: 'native:test', namespace: 'test', native: true, workspace: '' }
  f.discovery.rows.set(row.id, row)
  f.ctx.systemPrompt.section({ name: 'mcp:test', order: 1, text: 'secret instructions' })
  f.ctx.systemPrompt.section({ name: 'mcp:test:tools', order: 1, text: 'on-demand catalog example' })
  f.ctx.systemPrompt.section({ name: 'persona:keep', order: 2, text: 'keep my personality' })
  f.ctx.tools.register(
    defineTool({
      name: 'mcp__test__ping',
      description: 'ping',
      parameters: {},
      output: {
        schema: { type: 'json' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      execute: async () => true,
    }),
  )
  const prompt = await f.ctx.systemPrompt.assemble()
  assert.ok(!prompt.sections.some((s) => s.name === 'mcp:test:tools'))
  assert.ok(!JSON.stringify(prompt).includes('secret instructions'))
  assert.ok(!prompt.tools.some((tool) => tool.name.startsWith('mcp__')))
  assert.ok(JSON.stringify(prompt).includes('keep my personality'))
  f.store.state.global.mcp[row.id] = true
  const enabled = await f.ctx.systemPrompt.assemble()
  assert.ok(JSON.stringify(enabled).includes('secret instructions'))
  assert.ok(enabled.tools.some((tool) => tool.name.startsWith('mcp__')))
  assert.ok(enabled.sections.some((s) => s.name === 'mcp:test:tools'))
})
test('unrecognized or ambiguous MCP namespaces are denied conservatively', async (t) => {
  const f = await fixture(t)
  f.discovery.rows.set('a', { id: 'a', namespace: 'foo', native: true, workspace: '' })
  f.discovery.rows.set('b', { id: 'b', namespace: 'foo__bar', native: true, workspace: '' })
  f.store.state.global.mcp.a = true
  assert.equal(f.runtime.toolAllowed('mcp__unknown__run', ''), false)
  assert.equal(f.runtime.toolAllowed('mcp__foo__bar__run', ''), false)
  f.store.state.global.mcp.b = true
  assert.equal(f.runtime.toolAllowed('mcp__foo__bar__run', ''), true)
})

test('approved stdio MCP connects using the native client, dispatches and disconnects when disabled', async (t) => {
  const { mkdtemp, readFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const { normalizeMcp } = await import('../dist/discovery.js')
  const f = await fixture(t),
    dir = await mkdtemp(join(tmpdir(), 'wc-stdio-')),
    log = join(dir, 'calls')
  const row = normalizeMcp(
    'fake',
    { command: process.execPath, args: [fileURLToPath(new URL('./fake-mcp.mjs', import.meta.url)), log] },
    join(dir, 'config.json'),
  )
  f.discovery.rows.set(row.id, row)
  f.store.state.global.mcp[row.id] = true
  await f.runtime.sync()
  assert.equal(f.runtime.connectionStatus(row), 'disconnected')
  f.store.state.approvals[row.id] = row.fingerprint
  await f.runtime.sync()
  for (
    let i = 0;
    i < 100 && !f.ctx.tools.getAll().some((t) => t.name === 'mcp__' + row.namespace + '__ping');
    i++
  )
    await new Promise((r) => setTimeout(r, 20))
  const name = 'mcp__' + row.namespace + '__ping'
  assert.ok(
    f.ctx.tools.getAll().some((t) => t.name === name),
    f.runtime.connectionStatus(row),
  )
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(await readFile(log, 'utf8'), 'called\n')
  const a = f.agent()
  f.store.state.workspaces['/tmp/a'] = { skills: {}, mcp: { [row.id]: false } }
  assert.equal((await f.execute(name, {}, a)).isError, true)
  assert.equal(await readFile(log, 'utf8'), 'called\n')
  assert.equal(
    (await f.execute('read_mcp_resource', { server: row.namespace, uri: 'test://one' }, a)).isError,
    true,
  )
  f.store.state.global.mcp[row.id] = false
  await f.runtime.changed()
  assert.equal(f.runtime.connectionStatus(row), 'disconnected')
  assert.ok(!f.ctx.tools.getAll().some((t) => t.name === name))
})

test('MCP respects workspace revocation with the loading mode supported by the host', async (t) => {
  const { mkdtemp, readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const { normalizeMcp } = await import('../dist/discovery.js')
  const dir = await mkdtemp(join(tmpdir(), 'cap-demand-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const f = await fixture(t),
    log = join(dir, 'calls'),
    a = f.agent('/tmp/a'),
    b = f.agent('/tmp/b')
  const row = normalizeMcp(
    'fixture',
    {
      command: process.execPath,
      args: [fileURLToPath(new URL('./fake-mcp.mjs', import.meta.url)), log],
      toolLoading: 'on-demand',
    },
    join(dir, 'config.json'),
  )
  f.discovery.rows.set(row.id, row)
  f.store.state.workspaces['/tmp/a'] = { skills: {}, mcp: { [row.id]: true } }
  f.store.state.approvals[row.id] = row.fingerprint
  await f.runtime.changed()
  const prefix = 'mcp__' + row.namespace + '__',
    loader = prefix + 'load_tools',
    ping = prefix + 'ping'
  const eagerOnly = ['0.2.1-rc.3', '0.2.1-rc.5', '0.2.2-rc.2'].includes(mcpClient.version)
  const entry = eagerOnly ? ping : loader
  for (let i = 0; i < 100 && !f.ctx.tools.get(entry, a); i++) await new Promise((r) => setTimeout(r, 20))
  assert.ok(f.ctx.tools.get(entry, a))
  if (eagerOnly) {
    assert.ok(!f.ctx.tools.get(loader, a))
    assert.equal((await f.execute(ping, {}, b)).isError, true)
  } else {
    assert.ok(!f.ctx.tools.get(ping, a))
    assert.equal((await f.execute(loader, { tools: ['ping'] }, b)).isError, true)
    const loaded = await f.execute(loader, { tools: ['ping'] }, a)
    assert.equal(loaded.isError, false, JSON.stringify(loaded))
  }
  assert.equal((await f.execute(ping, {}, a)).isError, false)
  f.store.state.workspaces['/tmp/a'].mcp[row.id] = false
  await f.runtime.changed()
  assert.equal((await f.execute(ping, {}, a)).isError, true)
  assert.equal(await readFile(log, 'utf8'), 'called\n')
})

test('real filesystem provider discovers project Skills and policy governs their bodies', async (t) => {
  const { mkdtemp, mkdir, writeFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { CapabilitySkillProvider } = await import('../dist/skill-provider.js')
  const f = await fixture(t),
    dir = await mkdtemp(join(tmpdir(), 'wc-project-skills-'))
  await mkdir(join(dir, '.git'))
  for (const [root, name] of [
    ['.agents', 'agent-skill'],
    ['.claude', 'claude-skill'],
    ['.codex', 'codex-skill'],
  ]) {
    const folder = join(dir, root, 'skills', name)
    await mkdir(folder, { recursive: true })
    await writeFile(
      join(folder, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: Test skill\n---\nTEST BODY\n',
    )
  }
  let provider
  f.ctx.skills.registerProvider(
    (control) =>
      (provider = new CapabilitySkillProvider(f.ctx, control, {
        providerName: 'test-filesystem',
        dshHome: join(dir, 'user-dsh'),
        agentsHome: join(dir, 'user-agents'),
        watch: false,
      })),
  )
  t.after(() => provider.dispose())
  const raw = await f.runtime.originalSnapshot({ cwd: dir })
  assert.deepEqual(
    raw.skills.map((s) => s.name),
    ['agent-skill', 'claude-skill', 'codex-skill'],
  )
  const a = f.agent(dir)
  assert.equal((await f.ctx.skills.list({ scope: a, cwd: dir })).length, 0)
  f.store.state.workspaces[dir] = { skills: { 'claude-skill': true }, mcp: {} }
  const actual = await f.ctx.skills.list({ scope: a, cwd: dir })
  assert.deepEqual(
    actual.map((s) => s.name),
    ['claude-skill'],
  )
  assert.equal((await f.ctx.skills.get('claude-skill', { scope: a, cwd: dir })).content, 'TEST BODY')
  assert.equal(await f.ctx.skills.get('agent-skill', { scope: a, cwd: dir }), undefined)
})

test('nested tool dispatch passes through the same MCP execution guard', async (t) => {
  const f = await fixture(t)
  let called = 0
  const output = {
    schema: { type: 'json' },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
  }
  f.ctx.tools.register(
    defineTool({
      name: 'mcp__blocked__ping',
      description: 'ping',
      parameters: {},
      output,
      execute: async () => {
        called++
        return true
      },
    }),
  )
  f.ctx.tools.register(
    defineTool({
      name: 'nested_call',
      description: 'nested',
      parameters: {},
      output,
      execute: async (_args, exec) => {
        const result = await executeTool(f.ctx, {
          name: 'mcp__blocked__ping',
          arguments: {},
          agent: exec.agent,
          parent: exec.token,
          signal: exec.signal,
          callId: 'nested',
        })
        return { innerDenied: result.isError }
      },
    }),
  )
  const result = await f.execute('nested_call')
  assert.equal(result.isError, false)
  assert.equal(called, 0)
  assert.ok(JSON.stringify(result).includes('innerDenied'))
})

test('external source switch immediately hides and blocks external Skill bodies while native Skills remain', async (t) => {
  const f = await fixture(t)
  for (const [name, provider] of [
    ['native-skill', 'runtime'],
    ['external-skill', 'workspace-capabilities-filesystem'],
  ]) {
    f.ctx.skills.register({ name, provider, description: 'A skill', content: 'BODY', source: 'test' })
    f.store.state.global.skills[name] = true
  }
  assert.deepEqual(
    (await f.runtime.originalSnapshot()).skills.map((s) => s.name),
    ['native-skill'],
  )
  assert.equal(await f.ctx.skills.get('external-skill'), undefined)
  assert.ok(await f.ctx.skills.get('native-skill'))
  f.store.state.discovery.includeExternal = true
  assert.equal((await f.ctx.skills.list()).length, 2)
  assert.ok(await f.ctx.skills.get('external-skill'))
  f.store.state.discovery.includeExternal = false
  assert.equal(await f.ctx.skills.get('external-skill'), undefined)
  assert.equal((await f.ctx.skills.list()).length, 1)
})

test('DSH and imported filesystem providers discover disjoint roots and apply their own switches', async (t) => {
  const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { DshSkillProvider, CapabilitySkillProvider } = await import('../dist/skill-provider.js')
  const f = await fixture(t)
  const root = await mkdtemp(join(tmpdir(), 'wc-independent-sources-'))
  const workspace = join(root, 'dialogue')
  const dshHome = join(root, 'user-dsh')
  const agentsHome = join(root, 'user-agents')
  await mkdir(join(workspace, '.git'), { recursive: true })
  const config = { dshHome, agentsHome, watch: false }
  const skills = [
    [join(workspace, '.dsh/skills'), 'dialogue-dsh'],
    [join(dshHome, 'skills'), 'user-dsh'],
    [join(workspace, '.agents/skills'), 'dialogue-agents'],
    [join(workspace, '.codex/skills'), 'dialogue-codex'],
  ]
  for (const [directory, name] of skills) {
    const folder = join(directory, name)
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'SKILL.md'), `---\nname: ${name}\ndescription: Test skill\n---\nBODY\n`)
    f.store.state.global.skills[name] = true
  }
  const providers = []
  f.ctx.skills.registerProvider((control) => {
    const provider = new DshSkillProvider(f.ctx, control, {
      ...config,
      providerName: 'workspace-capabilities-dsh-filesystem',
    })
    providers.push(provider)
    return provider
  })
  f.ctx.skills.registerProvider((control) => {
    const provider = new CapabilitySkillProvider(f.ctx, control, {
      ...config,
      providerName: 'workspace-capabilities-filesystem',
    })
    providers.push(provider)
    return provider
  })
  t.after(async () => {
    await Promise.all(providers.map((provider) => provider.dispose()))
    await rm(root, { recursive: true })
  })
  const names = async (cwd) =>
    (await f.runtime.originalSnapshot(cwd ? { cwd } : {})).skills.map((skill) => skill.name)
  assert.deepEqual(await names(), ['user-dsh'])
  assert.deepEqual(await names(workspace), ['dialogue-dsh', 'user-dsh'])
  assert.equal(await f.ctx.skills.get('dialogue-dsh'), undefined)
  assert.equal(await f.ctx.skills.get('dialogue-agents', { cwd: workspace }), undefined)
  f.store.state.discovery.includeExternal = true
  assert.deepEqual(await names(workspace), ['dialogue-agents', 'dialogue-codex', 'dialogue-dsh', 'user-dsh'])
  f.store.state.discovery.includeDshSkills = false
  assert.deepEqual(await names(workspace), ['dialogue-agents', 'dialogue-codex'])
  assert.equal(await f.ctx.skills.get('dialogue-dsh', { cwd: workspace }), undefined)
  assert.equal((await f.ctx.skills.get('dialogue-agents', { cwd: workspace })).content, 'BODY')
})

test('switching external discovery off immediately blocks previously approved MCP before the scan finishes', async (t) => {
  const f = await fixture(t),
    row = {
      id: 'external',
      namespace: 'external',
      external: true,
      config: { transport: 'stdio', command: 'dummy' },
      workspace: '',
      fingerprint: 'hash',
    }
  f.discovery.rows.set(row.id, row)
  f.store.state.global.mcp[row.id] = true
  f.store.state.approvals[row.id] = 'hash'
  f.store.state.discovery.includeExternal = true
  assert.equal(f.runtime.toolAllowed('mcp__external__ping', ''), true)
  f.store.state.discovery.includeExternal = false
  assert.equal(f.runtime.toolAllowed('mcp__external__ping', ''), false)
  assert.equal(f.runtime.toolAllowed('read_mcp_resource', '', { server: 'external' }), false)
})

test('executor schemas respect workspace policy while management keeps disabled definitions and unload restores the native view', async (t) => {
  const f = await fixture(t)
  for (const name of ['enabled', 'disabled']) {
    const id = 'native:' + name
    f.discovery.rows.set(id, { id, name, namespace: name, native: true, workspace: '' })
    f.ctx.tools.register(
      defineTool({
        name: 'mcp__' + name + '__ping',
        description: name,
        parameters: {},
        output: {
          schema: { type: 'json' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
        },
        execute: async () => true,
      }),
    )
  }
  f.store.state.global.mcp['native:enabled'] = true
  const prompt = await f.ctx.systemPrompt.assemble()
  assert.ok(prompt.tools.some((tool) => tool.name === 'mcp__enabled__ping'))
  assert.ok(!prompt.tools.some((tool) => tool.name === 'mcp__disabled__ping'))
  assert.deepEqual(
    f.runtime
      .originalSchemas()
      .filter((tool) => tool.name.startsWith('mcp__'))
      .map((tool) => tool.name)
      .sort(),
    ['mcp__disabled__ping', 'mcp__enabled__ping'],
  )
  const raw = f.ctx.tools[symbols.original]
  await f.plugin.dispose()
  assert.equal(Object.hasOwn(raw, 'definitions'), false)
  assert.ok(f.ctx.tools.getAll().some((tool) => tool.name === 'mcp__disabled__ping'))
})

test('a later tool-view hook survives unload without retaining the disabled capability policy', async (t) => {
  const f = await fixture(t),
    raw = f.ctx.tools[symbols.original]
  const view = raw.registrations
  f.discovery.rows.set('native:disabled', {
    id: 'native:disabled',
    name: 'disabled',
    namespace: 'disabled',
    native: true,
    workspace: '',
  })
  f.ctx.tools.register(
    defineTool({
      name: 'mcp__disabled__ping',
      description: 'disabled',
      parameters: {},
      output: {
        schema: { type: 'json' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      execute: async () => true,
    }),
  )
  const policy = view.getAll,
    later = function (...args) {
      return policy.apply(this, args)
    }
  view.getAll = later
  assert.ok(!f.ctx.tools.getAll().some((x) => x.name === 'mcp__disabled__ping'))
  await f.plugin.dispose()
  assert.equal(view.getAll, later)
  assert.ok(f.ctx.tools.getAll().some((x) => x.name === 'mcp__disabled__ping'))
  view.getAll = policy
})

test('PTC bindings and locally loaded tools follow the active workspace just like standard tools', async (t) => {
  const { PtcToolRegistry } = await import('@deepseek-ai/dsh-tool-registry-ptc')
  const f = await fixture(t)
  const row = {
    id: 'native:scope',
    name: 'scope',
    namespace: 'scope',
    native: true,
    source: 'native',
    workspace: '',
  }
  f.discovery.rows.set(row.id, row)
  const owner = f.agent('/tmp/a'),
    other = f.agent('/tmp/b')
  const registry = new PtcToolRegistry(f.ctx, {
    name: 'run_code',
    runtime: {
      language: 'typescript',
      retainsState: false,
      isolation: 'fixture',
      programFormat: 'repl',
      executionInstructions: 'Test only',
      timeout: { defaultMs: 60000, maxMs: 120000 },
      release() {},
    },
  })
  owner.ctx.tools.setRoot(registry)
  const add = (ctx, name) =>
    ctx.tools.register(
      defineTool({
        name,
        description: name,
        parameters: {},
        output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
        execute: async () => 'pong',
      }),
    )
  add(f.ctx, 'mcp__scope__load_tools')
  add(owner.ctx, 'mcp__scope__ping')
  const names = () =>
    registry
      .bindings(owner)
      .map((x) => x.name)
      .filter((n) => n.startsWith('mcp__scope__'))
      .sort()
  f.store.state.global.mcp[row.id] = true
  await f.runtime.changed()
  assert.deepEqual(names(), ['mcp__scope__load_tools', 'mcp__scope__ping'])
  f.store.state.workspaces['/tmp/a'] = { skills: {}, mcp: { [row.id]: false } }
  await f.runtime.changed()
  assert.deepEqual(names(), [])
  assert.ok(f.ctx.tools.get('mcp__scope__load_tools', other))
  assert.equal(f.ctx.tools.get('mcp__scope__ping', other), undefined)
  delete f.store.state.workspaces['/tmp/a']
  await f.runtime.changed()
  assert.deepEqual(names(), ['mcp__scope__load_tools', 'mcp__scope__ping'])
})

test('a later snapshot/get hook does not retain a disposed policy', async (t) => {
  const f = await fixture(t)
  f.ctx.skills.register({ name: 'layered', description: 'entry', content: 'layer', source: 'test' })
  const raw = f.ctx.skills[symbols.original],
    before = raw.snapshot,
    get = raw.get
  raw.snapshot = function (...args) {
    return before.apply(this, args)
  }
  raw.get = function (...args) {
    return get.apply(this, args)
  }
  assert.equal(await raw.get('layered'), undefined)
  await f.plugin.dispose()
  assert.equal((await raw.get('layered')).content, 'layer')
  assert.equal((await raw.snapshot()).skills[0].name, 'layered')
})
test('remote and nested remote scopes cannot inherit local directory grants, including global allow', async (t) => {
  const f = await fixture(t),
    local = f.agent('/tmp/a'),
    remote = f.agent('/tmp/a', local)
  const row = { id: 'native:scoped', namespace: 'scoped', native: true, workspace: '' }
  f.store.state.global.mcp[row.id] = true
  f.store.state.global.skills.example = true
  f.discovery.rows.set(row.id, row)
  f.ctx.skills.register({ name: 'example', source: 'test', description: 'example', content: 'private' })
  f.ctx.provide('workingDirectory')
  f.ctx.set('workingDirectory', {
    host: (session) => (session === remote.session ? { id: 'fixture', cwd: '/tmp/a' } : undefined),
    get: () => '/tmp/a',
  })
  assert.equal((await f.ctx.skills.get('example', { scope: local })).content, 'private')
  assert.equal(await f.ctx.skills.get('example', { scope: remote }), undefined)
  assert.equal(
    (await f.ctx.skills.snapshot({ host: 'fixture', hostIsOnlyMachine: true, cwd: '/tmp/a' })).skills.length,
    0,
  )
  const { workspaceOf } = await import('../dist/policy.js')
  assert.equal(f.runtime.toolAllowed('mcp__scoped__ping', workspaceOf(remote)), false)
  assert.equal(f.runtime.toolAllowed('mcp__scoped__ping', workspaceOf(local)), true)
})
for (const allow of [undefined, [], ['mcp__test__ping']]) {
  test(
    'native root allow ' + JSON.stringify(allow) + ' intersects policy without changing management catalog',
    async (t) => {
      const f = await fixture(t),
        a = f.agent()
      const { apply } = await import('@deepseek-ai/dsh-tool-registry-native')
      apply(a.ctx, { allow })
      let calls = 0
      const row = { id: 'native:test', namespace: 'test', native: true, workspace: '' }
      f.discovery.rows.set(row.id, row)
      f.store.state.global.mcp[row.id] = true
      for (const name of ['mcp__test__ping', 'mcp__test__other']) {
        f.ctx.tools.register(
          defineTool({
            name,
            description: name,
            parameters: {},
            output: { schema: { type: 'json' }, render: () => [] },
            execute: async () => {
              calls++
              return true
            },
          }),
        )
        const ok = !allow || allow.includes(name)
        assert.equal(!!f.ctx.tools.get(name, a), ok)
        assert.equal(
          f.ctx.tools.getAll(a).some((x) => x.name === name),
          ok,
        )
        assert.equal((await f.execute(name, {}, a)).isError, !ok)
        assert.ok(f.runtime.originalSchemas().some((x) => x.name === name))
      }
      const before = calls
      assert.equal(calls, allow?.length ?? 2)
      f.store.state.global.mcp[row.id] = false
      assert.equal((await f.execute('mcp__test__ping', {}, a)).isError, true)
      assert.equal(calls, before)
    },
  )
}

test('approved loopback streamable HTTP connects and rotates credentials without replaying stale approval', async (t) => {
  const { createServer } = await import('node:http')
  const { normalizeMcp } = await import('../dist/discovery.js')
  let calls = 0,
    contacts = 0
  const server = createServer(async (req, res) => {
    contacts++
    if (req.method !== 'POST') {
      res.writeHead(405)
      res.end()
      return
    }
    let body = ''
    for await (const data of req) body += data
    const { method, params, id } = JSON.parse(body)
    if (id === undefined) {
      res.writeHead(202)
      res.end()
      return
    }
    const results = {
      initialize: {
        protocolVersion: params?.protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'loopback', version: '1' },
      },
      'tools/list': {
        tools: [{ name: 'ping', description: 'test ping', inputSchema: { type: 'object', properties: {} } }],
      },
      'tools/call': { content: [{ type: 'text', text: 'pong' }] },
    }
    if (method === 'tools/call') calls++
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ jsonrpc: '2.0', id, result: results[method] ?? {} }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  const f = await fixture(t)
  const rowFor = (key) =>
    normalizeMcp(
      'stream',
      { url: 'http://127.0.0.1:' + server.address().port + '/mcp', headers: { 'x-test-token': key } },
      '/tmp/loopback.json',
    )
  const row = rowFor('test-one')
  f.discovery.rows.set(row.id, row)
  f.store.state.global.mcp[row.id] = true
  await f.runtime.sync()
  assert.equal(contacts, 0)
  f.store.state.approvals[row.id] = row.fingerprint
  await f.runtime.sync()
  const name = 'mcp__' + row.namespace + '__ping'
  for (let i = 0; i < 60 && !f.ctx.tools.get(name); i++) await new Promise((r) => setTimeout(r, 25))
  assert.ok(f.ctx.tools.get(name), f.runtime.connectionStatus(row))
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(calls, 1)
  f.store.state.global.mcp[row.id] = false
  await f.runtime.sync()
  assert.equal(f.runtime.connectionStatus(row), 'disconnected')
  assert.equal((await f.execute(name)).isError, true)
  assert.equal(calls, 1)
  f.store.state.global.mcp[row.id] = true
  await f.runtime.sync()
  for (let i = 0; i < 60 && !f.ctx.tools.get(name); i++) await new Promise((r) => setTimeout(r, 25))
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(calls, 2)
  const updated = rowFor('test-two')
  f.discovery.rows.set(row.id, updated)
  await f.runtime.sync()
  assert.equal(f.runtime.connectionStatus(updated), 'disconnected')
  assert.equal((await f.execute(name)).isError, true)
  assert.equal(calls, 2)
  f.store.state.approvals[updated.id] = updated.fingerprint
  await f.runtime.sync()
  for (let i = 0; i < 60 && !f.ctx.tools.get(name); i++) await new Promise((r) => setTimeout(r, 25))
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(calls, 3)
})

test('skill body and summary requests cannot cross a root or host change while providers are pending', async (t) => {
  const f = await fixture(t),
    agent = f.agent('/tmp/a')
  f.ctx.skills.register({ name: 'delayed-example', description: 'scoped', content: 'test', source: 'test' })
  f.store.state.global.skills['delayed-example'] = true
  const dir = { host: () => undefined, get: () => agent.session.header.cwd }
  f.ctx.provide('workingDirectory')
  f.ctx.set('workingDirectory', dir)
  const run = async (change) => {
    const body = f.ctx.skills.get('delayed-example', { scope: agent })
    const summary = f.ctx.skills.snapshot({ scope: agent })
    change()
    assert.equal(await body, undefined)
    const result = await summary
    assert.equal(result.complete, false)
    assert.deepEqual(result.skills, [])
  }
  await run(() => {
    agent.session.header.cwd = '/tmp/b'
  })
  assert.equal((await f.ctx.skills.get('delayed-example', { scope: agent })).content, 'test')
  await run(() => {
    dir.host = () => ({ id: 'synthetic', cwd: '/tmp/b' })
  })
})

test('management reads the native tool catalog once even for multiple or overlapping namespaces', async (t) => {
  const f = await fixture(t)
  const { createApi } = await import('../dist/http-api.js')
  const rows = ['foo', 'foo__bar', 'other'].map((namespace) => ({
    name: namespace,
    id: 'native:' + namespace,
    namespace,
    native: true,
    source: 'DSH',
    workspace: '',
  }))
  for (const row of rows) f.discovery.rows.set(row.id, row)
  let reads = 0
  f.discovery.schemas = () => {
    reads++
    return [{ name: 'mcp__foo__bar__ping', description: 'visible' }]
  }
  const api = createApi({}, f.store, f.discovery, f.runtime)
  const v = await api.view()
  assert.equal(reads, 1)
  assert.deepEqual(
    v.mcp.map((row) => [row.tools, row.status]),
    [
      [1, 'native'],
      [1, 'native'],
      [0, 'configured'],
    ],
  )
  assert.equal(v.mcp[0].toolDetails[0].description, 'visible')
})

test('live MCP transport loss reports reconnecting before the native client restores its tools', async (t) => {
  const { mkdtemp, readFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const { normalizeMcp } = await import('../dist/discovery.js')
  const f = await fixture(t)
  const dir = await mkdtemp(join(tmpdir(), 'wc-drop-')),
    log = join(dir, 'calls')
  const row = normalizeMcp(
    'fixture',
    {
      command: process.execPath,
      args: [fileURLToPath(new URL('./fake-mcp.mjs', import.meta.url)), log, '--drop-once'],
    },
    join(dir, 'config.json'),
  )
  const name = 'mcp__' + row.namespace + '__ping'
  f.discovery.rows.set(row.id, row)
  f.store.state.global.mcp[row.id] = true
  f.store.state.approvals[row.id] = row.fingerprint
  await f.runtime.sync()
  const until = async (check) => {
    for (let i = 0; i < 200; i++) {
      if (check()) return
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    assert.fail('timeout for ' + f.runtime.connectionStatus(row))
  }
  await until(() => f.runtime.connectionStatus(row) === 'connected')
  assert.equal((await f.execute(name)).isError, false)
  await until(() => f.runtime.connectionStatus(row) === 'reconnecting')
  const status = f.runtime.connectionStatus(row)
  assert.equal(status, 'reconnecting')
  await until(() => f.runtime.connectionStatus(row) === 'connected')
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(await readFile(log, 'utf8'), 'called\ncalled\n')
  await f.plugin.dispose()
  assert.equal(f.runtime.connectionStatus(row), 'disconnected')
  assert.equal(f.ctx.tools.get(name), undefined)
  let restarted
  const owner = f.ctx.plugin({
    name: 'restart-after-disconnect',
    inject: ['skills', 'tools', 'agents'],
    apply(child) {
      restarted = createRuntime(child, f.store, f.discovery)
    },
  })
  await owner.await()
  await restarted.sync()
  await until(() => restarted.connectionStatus(row) === 'connected')
  assert.equal((await f.execute(name)).isError, false)
  assert.equal(await readFile(log, 'utf8'), 'called\ncalled\ncalled\n')
  await owner.dispose()
})

test('native managed host status is live without a rescan and no diagnostics enter settings JSON', async (t) => {
  const f = await fixture(t)
  let status = { state: 'disabled' }
  f.discovery.managed = () => [{ name: 'configured', configured: true, status }]
  await f.discovery.scan()
  const api = createApi({}, f.store, f.discovery, f.runtime)
  for (const [state, expected] of [
    ['disabled', 'native-disabled'],
    ['waiting-authorization', 'waiting-authorization'],
    ['waiting-credentials', 'waiting-credentials'],
    ['failed', 'error'],
    ['reconnecting', 'reconnecting'],
    ['connecting', 'connecting'],
    ['connected', 'connected-no-tools'],
    ['closed', 'disconnected'],
  ]) {
    status = { state, lastError: 'internal-diagnostic-placeholder' }
    const v = await api.view()
    assert.equal(v.mcp[0].status, expected, state)
    assert.ok(!JSON.stringify(v).includes('internal-diagnostic-placeholder'))
  }
})
