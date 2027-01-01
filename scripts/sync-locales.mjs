import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { zh, en } from '../dist/locales.js'
assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
for (const [locale, dictionary] of Object.entries({ zh, en })) {
  const params = (text) => [...text.matchAll(/\{(p\d+)\}/g)].map((match) => match[1]).sort()
  for (const key of Object.keys(zh)) assert.deepEqual(params(dictionary[key]), params(zh[key]), key)
  const file = new URL('../locale/' + locale + '.json', import.meta.url)
  // Plugin-page copy is maintained independently of the runtime string dictionary.
  const { meta } = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(meta.title, dictionary['Skill 与 MCP'])
  assert.ok(meta.description?.trim() && meta.detail)
  await readFile(new URL('../' + meta.detail, import.meta.url), 'utf8')
}
