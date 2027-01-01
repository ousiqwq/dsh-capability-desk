import { isolated } from './browser-isolated.mjs'
import { chromium, firefox } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const { url, output, intercept } = await isolated()
const browser = await (process.env.DSH_TEST_BROWSER === 'firefox' ? firefox : chromium).launch({
  headless: true,
})
const results = []
try {
  for (const [locale, colorScheme] of [
    ['zh-CN', 'dark'],
    ['en-US', 'light'],
  ]) {
    const page = await browser.newPage({ locale, colorScheme, viewport: { width: 1440, height: 960 } }),
      errors = []
    page.setDefaultTimeout(6500)
    page.on('pageerror', (error) => errors.push(error.message))
    await intercept(page)
    const welcome = page.getByRole('dialog', { name: /^(开始使用|Get started)$/ })
    await page.addLocatorHandler(welcome, async () =>
      welcome.getByRole('button', { name: /^(关闭|Close)$/ }).evaluate((el) => el.click()),
    )
    await page.goto(url)
    await page
      .getByRole('button', { name: /^(继续|Continue)$/ })
      .click({ timeout: 1000 })
      .catch(() => {})
    await page.getByRole('button', { name: /^(账号菜单|Account menu)$/ }).click()
    await page
      .getByText(/^(设置|Settings)$/)
      .last()
      .click()
    await page.getByRole('button', { name: /^(Skill 与 MCP|Skills & MCP)$/ }).click()
    const app = page.locator('.wc-page')
    await app.locator('.wc-modes button').nth(1).click()
    const title = await app.locator('h2').innerText()
    assert.equal(title, locale === 'zh-CN' ? 'Skill 与 MCP' : 'Skills & MCP')
    for (const width of [1440, 900, 390]) {
      await page.setViewportSize({ width, height: 960 })
      const controls = app.locator('.wc-rule-trigger:enabled, .wc-scope-trigger:enabled')
      const count = await controls.count()
      assert.ok(count >= 3)
      for (let i = 0; i < count; i++) {
        const control = controls.nth(i)
        await control.scrollIntoViewIfNeeded()
        await control.click()
        const menu = page.getByRole('menu').first()
        await menu.waitFor()
        await page.waitForTimeout(120)
        const field = await control.boundingBox(),
          popup = await menu.boundingBox()
        const owner = await menu.getAttribute('data-menu-owner')
        assert.equal(owner, await control.getAttribute('aria-label'))
        const gap = Math.min(
          Math.abs(popup.y - field.y - field.height - 4),
          Math.abs(field.y - popup.y - popup.height - 4),
        )
        assert.ok(gap < 2, JSON.stringify({ field, popup, width }))
        assert.ok(popup.x >= 10 && popup.x + popup.width <= width - 10)
        if (i === 1)
          await page.screenshot({
            path: join(output, 'menu-' + locale + '-' + width + '.png'),
            animations: 'disabled',
          })
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Escape')
        await menu.waitFor({ state: 'hidden' })
        assert.equal(await control.getAttribute('aria-expanded'), 'false')
        results.push({ width, locale, colorScheme, owner, gap })
      }
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
  await writeFile(join(output, 'menus.json'), JSON.stringify(results, null, 2))
  console.log('PASS', results.length, 'anchored native menus, keyboard, light/dark and English/Chinese')
} finally {
  await browser.close()
}
