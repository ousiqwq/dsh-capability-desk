export async function flatView(page) {
  await page.getByRole('button', { name: '平铺卡片', exact: true }).click()
}

export async function preferences(page, tab = '翻译') {
  const panel = page.getByRole('dialog', { name: 'Skill 与 MCP 设置', exact: true })
  if (!(await panel.isVisible()))
    await page.locator('.wc-page').getByRole('button', { name: '设置', exact: true }).click()
  const category = panel.getByRole('tab', { name: tab, exact: true })
  if ((await category.getAttribute('aria-selected')) !== 'true') await category.click()
  return panel
}

export async function library(page) {
  const back = page.locator('.wc-preferences-dialog').getByRole('button', { name: '完成', exact: true })
  if (await back.isVisible()) await back.click()
}

export async function translationPicker(page, key) {
  const panel = await preferences(page),
    picker = panel.getByLabel('选择条目', { exact: true })
  if (!(await picker.isVisible())) await panel.locator('summary').filter({ hasText: '单项翻译' }).click()
  await picker.selectOption(key)
  return panel.locator('.wc-translation-actions')
}
