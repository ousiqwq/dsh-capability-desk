import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { emptyPolicy, allowed } from '../dist/policy.js'
import { PolicyStore } from '../dist/store.js'
import { editLibrary } from '../dist/library.js'

const known = new Set(['skill:a', 'skill:b', 'mcp:a', 'mcp:z'])
async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'cap-library-')),
    file = join(dir, 'policy.json')
  const original = emptyPolicy()
  delete original.library
  original.global.skills = { a: true, b: false }
  original.global.mcp.a = true
  await writeFile(file, JSON.stringify(original))
  const store = await new PolicyStore(file).init()
  const act = (edit, workspace = '') =>
    store.update(store.state.revision, (state) => editLibrary(state, edit, workspace, known))
  const create = async (name, parent = '') => {
    await act({ operation: 'create', name, description: 'Example', parent })
    return store.state.library.find((n) => n.name === name && n.parent === parent).id
  }
  return { store, file, act, create }
}

test('old policies retain explicit rules, all three defaults are off and nested gates inherit by workspace', async () => {
  const { store, file, act, create } = await fixture()
  assert.deepEqual(store.state.defaults, { skills: false, mcp: false })
  assert.equal(store.state.discovery.includeExternal, false)
  const root = await create('Tools'),
    child = await create('More', root)
  for (const id of ['skill:a', 'mcp:a', 'skill:b']) await act({ operation: 'move', id, parent: child })
  const enabled = (kind, id, w) => allowed(store.state, kind, id, w)
  await act({ operation: 'gate', id: root, value: false })
  assert.equal(enabled('skills', 'a', '/one'), false)
  assert.equal(enabled('mcp', 'a', '/two'), false)
  await act({ operation: 'gate', id: root, value: true }, '/one')
  assert.equal(enabled('skills', 'a', '/one'), true)
  assert.equal(enabled('mcp', 'a', '/one'), true)
  assert.equal(enabled('skills', 'b', '/one'), false)
  assert.equal(allowed(store.state, 'mcp', 'a', '/one', '/two'), false)
  assert.deepEqual(store.state.approvals, {})
  await act({ operation: 'gate', id: child, value: false }, '/one')
  assert.equal(enabled('mcp', 'a', '/one'), false)
  await act({ operation: 'gate', id: child, value: null }, '/one')
  assert.equal(enabled('mcp', 'a', '/one'), true)
  const restored = await new PolicyStore(file).init()
  assert.deepEqual(restored.state, store.state)
  assert.equal(allowed(restored.state, 'skills', 'a', '/two'), false)
})

test('relative drops persist order, invalid moves roll back, dissolving lifts children and clears folder rules', async () => {
  const { store, act, create } = await fixture()
  const root = await create('Top'),
    child = await create('Nested', root)
  await act({ operation: 'move', id: 'skill:a', parent: child })
  await act({ operation: 'move', id: root, anchor: 'mcp:a', after: true })
  assert.deepEqual(
    store.state.library.filter((n) => !n.parent).map((n) => n.id),
    ['skill:b', 'mcp:a', root, 'mcp:z'],
  )
  const revision = store.state.revision
  await assert.rejects(act({ operation: 'move', id: root, parent: child }), /子文件夹/)
  await assert.rejects(act({ operation: 'move', id: 'skill:missing', parent: child }), /未发现/)
  await assert.rejects(act({ operation: 'create', name: 'Nested', description: '', parent: root }), /同名/)
  assert.equal(store.state.revision, revision)
  await act({ operation: 'edit', id: child, name: 'Updated', description: ' new ' })
  await act({ operation: 'gate', id: root, value: false }, '/one')
  await act({ operation: 'dissolve', id: root })
  assert.deepEqual(
    store.state.library.filter((n) => !n.parent).map((n) => n.id),
    ['skill:b', 'mcp:a', child, 'mcp:z'],
  )
  assert.equal(store.state.library.find((n) => n.id === child).description, 'new')
  assert.equal(store.state.library.find((n) => n.id === 'skill:a').parent, child)
  assert.deepEqual(store.state.workspaces['/one'].folders, {})
})
