import { isolated } from './browser-isolated.mjs'
import { chromium } from 'playwright'
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
const { dir, url, root, output, intercept } = await isolated()
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1280, height: 960 } })
const errors = []
const api = root + '/workspace-capabilities/v1'
const app = page.locator('.wc-page')
const state = async (path) =>
  (await page.request.get(api + '/state?workspace=' + encodeURIComponent(path))).json()
const rpc = async (method, request) => {
  const response = await page.request.post(root + '/api/workspace/' + method, {
    headers: { Origin: root },
    data: {
      type: 'client-request',
      rpcId: randomUUID(),
      method: 'workspace/' + method,
      payload: { args: { request } },
    },
  })
  const answer = await response.json()
  assert.equal(answer.result.ok, true, JSON.stringify(answer.result.error))
  return answer.result.value
}
const shot = async (name) => page.screenshot({ path: join(output, name + '.png'), animations: 'disabled' })
const button = (parent, name) => parent.getByRole('button', { name, exact: true })
const testRoot = join(dir, 'work', randomUUID())
const dirs = ['alpha', 'beta', 'attached'].map((x) => join(testRoot, x))
const [first, second, extra] = dirs
for (const [index, path] of dirs.entries()) {
  await mkdir(join(path, '.git'), { recursive: true })
  const name = ['alpha-skill', 'beta-skill', 'attached-skill'][index]
  const folder = join(path, '.dsh/skills', name)
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'SKILL.md'), '---\nname: ' + name + '\ndescription: Example\n---\nTest')
}
page.setDefaultTimeout(7500)
page.on('pageerror', (e) => errors.push(e.message))
try {
  await intercept(page)
  const welcome = page.getByRole('dialog', { name: /^(开始使用|Get started)$/ })
  await page.addLocatorHandler(welcome, async () =>
    welcome.getByRole('button', { name: /^(关闭|Close)$/ }).evaluate((el) => el.click()),
  )
  await page.goto(url)
  await page
    .getByRole('button', { name: /^(继续|Continue)$/ })
    .click({ timeout: 1200 })
    .catch(() => {})
  const x = (await rpc('create', { path: first })).workspace
  const y = (await rpc('create', { path: second })).workspace
  await rpc('rename', { workspaceId: x.workspaceId, title: 'Shared' })
  await rpc('rename', { workspaceId: y.workspaceId, title: 'Shared' })
  let view = await state('')
  assert.equal(view.workspaces.filter((w) => w.title === 'Shared').length, 2)
  await rpc('rename', { workspaceId: x.workspaceId, title: 'Alpha' })
  await rpc('rename', { workspaceId: y.workspaceId, title: 'Beta' })
  const update = async (path) =>
    rpc('updateEnvironment', {
      environmentId: y.defaultEnvironmentId,
      resources: [
        { kind: 'dir', path },
        { kind: 'dir', path: extra },
      ],
    })
  await update(first)
  view = await state('')
  assert.equal(view.workspaces.filter((w) => w.path === first).length, 1)
  assert.equal(view.workspaces.find((w) => w.path === first).registrations.length, 2)
  assert.ok(!view.workspaces.some((w) => w.path === extra))
  assert.ok(!view.skills.some((s) => s.name === 'attached-skill'))
  await button(page, '账号菜单').click()
  await page.getByText('设置', { exact: true }).last().click()
  await button(page, 'Skill 与 MCP').click()
  await button(app, '平铺卡片').click()
  await button(app, '规则范围').click()
  await page.locator('.wc-scope-option').filter({ hasText: '共用目录规则' }).click()
  const openRule = async () => {
    await button(app, 'alpha-skill 规则').click()
    await page.getByRole('menuitem', { name: '启用', exact: true }).click()
  }
  await openRule()
  const modal = page.getByRole('dialog', { name: '确认共用目录授权' })
  await modal.waitFor()
  await shot('shared-permissions')
  await button(modal, '取消').click()
  assert.equal((await state(first)).skills.find((s) => s.name === 'alpha-skill').enabled, false)
  await openRule()
  await Promise.all([
    page.waitForResponse((r) => r.url() === api + '/action'),
    button(modal, '应用到共用目录').click(),
  ])
  assert.equal((await state(first)).skills.find((s) => s.name === 'alpha-skill').enabled, true)
  await update(second)
  assert.equal((await state(second)).skills.find((s) => s.name === 'beta-skill').enabled, false)
  assert.equal((await state(first)).skills.find((s) => s.name === 'alpha-skill').enabled, true)
  assert.deepEqual(errors, [])
  await writeFile(
    join(output, 'environments.json'),
    JSON.stringify(
      {
        sameTitle: true,
        samePath: true,
        extraSkipped: true,
        cancelNoWrite: true,
        confirmedSharedGrant: true,
        mainDirectoryMoveNoGrant: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  )
  console.log('PASS environment aliases, attached roots, consent and move')
} catch (error) {
  await page.screenshot({ path: join(dir, 'shared-failure.png') })
  throw error
} finally {
  await browser.close()
}
