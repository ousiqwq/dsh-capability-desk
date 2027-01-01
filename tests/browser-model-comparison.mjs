import { isolated } from './browser-isolated.mjs'
import { preferences, library } from './browser-library-controls.mjs'
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const { dir, url, root, intercept, output } = await isolated()
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({
  locale: 'zh-CN',
  viewport: { width: 1440, height: 960 },
  colorScheme: 'dark',
})
const app = page.locator('.wc-page'),
  api = root + '/workspace-capabilities/v1'
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(6500)
const report = {}
const button = (parent, name) => parent.getByRole('button', { name, exact: true })
const state = async () => {
  const r = await page.request.get(api + '/state')
  assert.equal(r.status(), 200)
  return r.json()
}
const events = async () =>
  (await readFile(join(dir, 'data/mock-events.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((r) => JSON.parse(r))
const until = async (title, check) => {
  for (let i = 0; i < 90; i++) {
    if (await check()) return
    await page.waitForTimeout(120)
  }
  throw Error('Timed out: ' + title)
}
const refresh = () => button(app, '重新发现').click()
const shot = async (name) => page.screenshot({ path: join(output, name + '.png'), animations: 'disabled' })
const action = async (click) => {
  const pending = page.waitForResponse((r) => r.url() === api + '/action')
  await click()
  const response = await pending
  assert.equal(response.status(), 200)
  return response.json()
}
try {
  await intercept(page)
  const welcome = page.getByRole('dialog', { name: /^(开始使用|Get started)$/ })
  await page.addLocatorHandler(welcome, async () =>
    welcome.getByRole('button', { name: /^(关闭|Close)$/ }).evaluate((el) => el.click()),
  )
  await page.goto(url)
  const initial = await state()
  assert.equal(initial.translation.model.provider, 'cap-local')
  await page
    .getByRole('button', { name: /^(继续|Continue)$/ })
    .click({ timeout: 1200 })
    .catch(() => {})
  await button(page, '账号菜单').click()
  await page.getByText('设置', { exact: true }).last().click()
  await button(page, 'Skill 与 MCP').click()
  await button(app, '平铺卡片').click()
  await action(refresh)
  let modal = await preferences(page, '常规')
  const external = modal.getByRole('switch', { name: /扫描其他应用/ })
  const dsh = modal.getByRole('switch', { name: /自动扫描 DSH/ })
  assert.ok((await action(() => external.click())).skills.some((s) => s.name === 'external-skill'))
  let v = await action(() => dsh.click())
  assert.ok(
    v.skills.some((s) => s.name === 'external-skill') && !v.skills.some((s) => s.name === 'demo-skill'),
  )
  v = await action(() => external.click())
  assert.ok(!v.skills.some((s) => s.name === 'external-skill'))
  v = await action(() => dsh.click())
  assert.ok(v.skills.some((s) => s.name === 'demo-skill'))
  report.sources = true
  await library(page)
  const search = app.getByRole('searchbox')
  await search.fill('queue-')
  assert.equal(await app.locator('article').count(), 12)
  modal = await preferences(page)
  assert.match(await modal.innerText(), /tiny/)
  await button(modal, '翻译当前列表').click()
  await until(
    'batch translated',
    async () =>
      (await state()).skills.filter((s) => s.name.startsWith('queue-') && s.translation).length === 12,
  )
  await library(page)
  await app.getByText('模拟译文 简体中文 tiny', { exact: true }).first().waitFor()
  const start = (await events()).filter((e) => e.event === 'start')
  report.batchCalls = start.length
  report.maxConcurrent = Math.max(...start.map((e) => e.active))
  assert.equal(report.batchCalls, 12)
  assert.ok(report.maxConcurrent <= 8 && report.maxConcurrent > 1)
  await shot('translations')
  await search.fill('queue-00')
  await button(app, '去除翻译 queue-00').click()
  await until('clear', async () => !(await state()).skills.find((s) => s.name === 'queue-00').translation)
  await button(app, '重新翻译 queue-00').click()
  await until(
    'retranslate',
    async () => !!(await state()).skills.find((s) => s.name === 'queue-00').translation,
  )
  report.clearAndRetranslate = true
  modal = await preferences(page)
  const language = modal.locator('.wc-language-input')
  await language.fill('English')
  await button(modal, '保存语言').click()
  await until('language updated', async () => (await state()).translation.target.key === 'en')
  await library(page)
  await button(app, '重新翻译 queue-00').click()
  await app.getByText('模拟译文 English tiny', { exact: true }).waitFor()
  report.languageSwitch = true
  await search.fill('mock')
  const row = initial.mcp.find((i) => i.name === 'mock')
  assert.equal(row.approved, false)
  const card = app.locator('article[data-capability="' + row.id + '"]')
  await action(() => button(card, '批准配置并启用连接').click())
  await until('connected', async () =>
    (await state()).mcp.find((m) => m.id === row.id)?.toolDetails.some((t) => t.name.endsWith('__ping')),
  )
  await action(refresh)
  await card.locator('summary').filter({ hasText: '工具说明' }).click()
  assert.match(await card.innerText(), /__ping/)
  await shot('mcp-connected')
  await button(card, 'mock 规则').click()
  await action(() => page.getByRole('menuitem', { name: '禁用', exact: true }).click())
  assert.equal((await state()).mcp.find((m) => m.id === row.id).status, 'disconnected')
  report.approvedAndDisabled = true
  assert.deepEqual(errors, [])
  report.pageErrors = errors
  await writeFile(join(output, 'model.json'), JSON.stringify(report, null, 2))
  console.log(report)
} catch (error) {
  await page.screenshot({ path: join(dir, 'model-failure.png') })
  console.error(report, (await app.innerText({ timeout: 200 }).catch(() => '')).slice(0, 190))
  throw error
} finally {
  await browser.close()
}
