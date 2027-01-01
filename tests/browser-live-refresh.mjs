import { isolated } from './browser-isolated.mjs'
import { chromium } from 'playwright'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const { url, root, output, intercept } = await isolated()
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 960 } })
const api = root + '/workspace-capabilities/v1'
const errors = []
const stateResponse = (r) => r.url().startsWith(api + '/state?')
const button = (page, name) => page.getByRole('button', { name, exact: true })
const mount = async (first) => {
  const page = await context.newPage()
  await intercept(page)
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  const welcome = page.getByRole('dialog', { name: /^(开始使用|Get started)$/ })
  await page.addLocatorHandler(welcome, async () =>
    welcome.getByRole('button', { name: /^(关闭|Close)$/ }).evaluate((el) => el.click()),
  )
  await page.goto(first ? url : root)
  await button(page, '继续')
    .click({ timeout: 1000 })
    .catch(() => {})
  await button(page, '账号菜单').click()
  await page.getByText('设置', { exact: true }).last().click()
  const loaded = page.waitForResponse(stateResponse)
  await button(page, 'Skill 与 MCP').click()
  assert.equal((await loaded).status(), 200)
  await button(page, '平铺卡片').click()
  await button(page, 'demo-skill 规则').waitFor()
  return page
}
const visibility = (page, hidden = false) =>
  page.evaluate((v) => {
    Object.defineProperty(document, 'hidden', { value: v, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
const setRule = async (page, name) => {
  await button(page, 'demo-skill 规则').click()
  const saved = page.waitForResponse((r) => r.url() === api + '/action')
  await page.getByRole('menuitem', { name, exact: true }).click()
  return (await saved).status()
}
try {
  const first = await mount(true),
    second = await mount(false)
  const getBadge = (page) => page.locator('[data-capability="demo-skill"] .wc-badge').innerText()
  const before = await getBadge(first)
  assert.equal(await getBadge(second), before)
  const next = before === '可用' ? '禁用' : '启用'
  const initial = second.waitForResponse(stateResponse)
  await visibility(second)
  assert.equal((await initial).status(), 304)
  await visibility(second, true)
  assert.equal(await setRule(first, next), 200)
  const changed = await getBadge(first)
  assert.notEqual(changed, before)
  await second.waitForTimeout(4200)
  assert.equal(await getBadge(second), before)
  assert.equal(await setRule(second, next), 409)
  const refreshed = second.waitForResponse(stateResponse)
  await visibility(second)
  assert.equal((await refreshed).status(), 200)
  await second.waitForFunction(
    (v) => document.querySelector('[data-capability="demo-skill"] .wc-badge')?.innerText === v,
    changed,
  )
  await second.route(
    api + '/state?*',
    (route) => route.fulfill({ status: 401, contentType: 'text/plain', body: 'unauthorized' }),
    { times: 1 },
  )
  const denied = second.waitForResponse((r) => stateResponse(r) && r.status() === 401)
  await visibility(second)
  await denied
  await button(second, 'demo-skill 规则').waitFor({ state: 'detached' })
  const restored = second.waitForResponse(stateResponse)
  await visibility(second)
  const ok = await restored
  assert.equal(ok.status(), 200)
  assert.equal(ok.request().headers()['if-none-match'], undefined)
  await button(second, 'demo-skill 规则').waitFor()
  let reads = 0
  const hold = Promise.withResolvers()
  const started = Promise.withResolvers()
  await second.route(api + '/state?*', async (route) => {
    reads++
    started.resolve()
    await hold.promise
    await route.continue().catch(() => {})
  })
  await visibility(second)
  await started.promise
  await Promise.all(Array.from({ length: 8 }, () => visibility(second)))
  await second.waitForTimeout(4350)
  assert.equal(reads, 1)
  const cancelled = second.waitForEvent('requestfailed', {
    predicate: (r) => r.url().startsWith(api + '/state?'),
  })
  await button(second, '通用设置').click()
  await cancelled
  hold.resolve()
  await visibility(second)
  await second.waitForTimeout(4200)
  assert.equal(reads, 1)
  assert.deepEqual(errors, [])
  const result = {
    twoPages: true,
    unchanged: 304,
    admissionRecovered: true,
    staleWrite: 409,
    visibilitySync: true,
    syntheticVisibilityEvents: true,
    overlappingReads: reads,
    unmountAbort: true,
    unmountedReads: reads - 1,
    errors,
  }
  await writeFile(join(output, 'live-refresh.json'), JSON.stringify(result, null, 2))
  console.log(result)
} finally {
  await browser.close()
}
