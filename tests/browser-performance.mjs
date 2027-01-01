import { isolated } from './browser-isolated.mjs'
import { chromium } from 'playwright'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const { url, root, intercept, output } = await isolated()
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  locale: 'zh-CN',
  viewport: { width: 1280, height: 960 },
  colorScheme: 'dark',
})
const api = root + '/workspace-capabilities/v1'
const statusCounts = {},
  timings = [],
  errors = []
const bodies = []
let responses = 0
try {
  async function mount(i) {
    const page = await context.newPage()
    await intercept(page)
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(10000)
    const welcome = page.getByRole('dialog', { name: /^(开始使用|Get started)$/ })
    await page.addLocatorHandler(welcome, async () =>
      welcome.getByRole('button', { name: /^(关闭|Close)$/ }).evaluate((el) => el.click()),
    )
    await page.goto(i ? root : url)
    await page
      .getByRole('button', { name: /^(继续|Continue)$/ })
      .click({ timeout: 800 })
      .catch(() => {})
    await page.getByRole('button', { name: '账号菜单', exact: true }).click()
    await page.getByText('设置', { exact: true }).last().click()
    const at = performance.now()
    await page.getByRole('button', { name: 'Skill 与 MCP', exact: true }).click()
    await page.locator('.wc-page .wc-lead').last().waitFor()
    const openMs = performance.now() - at
    const rows = await page.locator('.wc-lead').count()
    assert.ok(rows >= 195)
    page.on('response', (r) => {
      if (r.url().startsWith(api + '/state?')) {
        responses++
        statusCounts[r.status()] = (statusCounts[r.status()] ?? 0) + 1
        bodies.push(
          r.status() === 304
            ? Promise.resolve(0)
            : r
                .body()
                .then((body) => body.length)
                .catch(() => -1),
        )
      }
    })
    await page.evaluate(() => {
      window.bench = { total: 0, peak: 0, mutations: 0, visible: !document.hidden, commits: 0 }
      const root = document.querySelector('.wc-page')
      new MutationObserver((batch) => {
        window.bench.mutations += batch.length
      }).observe(root, { attributes: true, subtree: true, childList: true, characterData: true })
      // React DOM updates the props object on each commit. Track identity over time, leaving the host untouched.
      const trigger = document.querySelector('.wc-page .wc-lead')
      const key = Object.keys(trigger).find((k) => k.startsWith('__reactProps$'))
      let previous = key && trigger[key]
      window.bench.hasProps = !!key
      setInterval(() => {
        if (key && previous !== trigger[key]) {
          window.bench.commits++
          previous = trigger[key]
        }
      }, 100)
      const observer = new PerformanceObserver((entry) => {
        for (const task of entry.getEntries()) {
          window.bench.total += task.duration
          window.bench.peak = Math.max(window.bench.peak, task.duration)
        }
      })
      observer.observe({ type: 'longtask' })
    })
    return { page, openMs, rows }
  }
  const a = await mount(0)
  const b = await Promise.all([1, 2, 3].map(mount))
  const pages = [a, ...b]
  const loops = async () => {
    const start = performance.now()
    const response = await context.request.get(api + '/state?workspace=')
    assert.equal(response.status(), 200)
    const v = await response.json()
    assert.equal(v.mcp.length, 45)
    assert.ok(v.skills.length >= 150)
    timings.push(performance.now() - start)
  }
  for (let i = 0; i < 14; i++) await loops()
  const read = () => pages.map(async ({ page }) => page.evaluate(() => window.bench))
  bodies.length = 0
  responses = 0
  for (const code of Object.keys(statusCounts)) delete statusCounts[code]
  await a.page.waitForTimeout(9000)
  const idle = await Promise.all(read())
  const idleReads = responses,
    idleStatus = { ...statusCounts }
  const sizes = await Promise.all(bodies)
  assert.ok(sizes.every((n) => n >= 0))
  const idleBytes = sizes.reduce((a, b) => a + b, 0)
  const durations = []
  for (const query of ['bench-01', 'bench-0', 'bench-', 'bench-149', '']) {
    const start = performance.now()
    await a.page.getByRole('searchbox').fill(query)
    await a.page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    durations.push(performance.now() - start)
  }
  const sorted = timings.slice(1).sort((a, b) => a - b)
  const report = {
    rows: pages.map((p) => p.rows),
    openMs: pages.map((p) => p.openMs),
    apiWarmMs: sorted,
    apiMedian: sorted[6],
    idleReads,
    idleBytes,
    sizes,
    idleStatus,
    idle,
    searchDurations: durations,
    errors,
  }
  assert.equal(errors.length, 0)
  await writeFile(join(output, 'performance.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report))
} finally {
  await browser.close()
}
