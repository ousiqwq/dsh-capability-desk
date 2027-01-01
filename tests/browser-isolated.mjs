import { readFile, mkdir, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

export async function isolated() {
  const dir = await realpath(process.env.DSH_TEST_ROOT)
  const output = resolve(process.env.DSH_TEST_ARTIFACTS)
  await mkdir(output, { recursive: true })
  const pid = (await readFile(join(dir, 'pid'), 'utf8')).trim()
  assert.match(pid, /^\d+$/)
  assert.equal(await realpath('/proc/' + pid + '/cwd'), join(dir, 'work'))
  const env = (await readFile('/proc/' + pid + '/environ', 'utf8')).split('\0')
  assert.ok(env.includes('DSH_HOME=' + join(dir, 'data')) && env.includes('HOME=' + join(dir, 'user')))
  const url = (await readFile(join(dir, 'log'), 'utf8')).match(
    /http:\/\/127\.0\.0\.1:\d+\/\?token=[\w.~-]+/,
  )?.[0]
  assert.ok(url)
  const root = new URL(url).origin
  const intercept = (page) =>
    page.route('**/*', (r) => (new URL(r.request().url()).origin === root ? r.continue() : r.abort()))
  return { dir, root, url, output, intercept }
}
