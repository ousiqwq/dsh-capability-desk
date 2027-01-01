import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import { appendFileSync, existsSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
export const name = 'capability-fixture'
export const inject = ['llm']
let active = 0
const seen = new Set()
const log = (v) => appendFileSync(process.env.DSH_HOME + '/mock-events.jsonl', JSON.stringify(v) + '\n')
class Adapter extends LlmAdapter {
  listModels(provider) {
    return Promise.resolve(['tiny', 'second'].map((id) => ({ provider, id, name: id })))
  }
  resolveModel(provider, model) {
    return Promise.resolve({ provider, id: model, name: model })
  }
  async *stream(options) {
    const { messages, system, model, signal } = options
    const input = messages.at(-1)?.content?.[0]?.text || ''
    const translation = typeof system === 'string' && system.includes('translation settings')
    let text = 'Fixture'
    if (translation) {
      const { items } = JSON.parse(input)
      if (
        !items.every((i) => Object.keys(i).every((k) => ['key', 'name', 'kind', 'description'].includes(k)))
      )
        throw Error('unexpected fields')
      const target = JSON.parse(system.split('Translation settings (data): ')[1]).targetLanguage
      const key = items[0].key
      log({ event: 'start', active: ++active, model, target, key })
      try {
        await wait(350, null, { signal })
      } finally {
        log({ event: 'end', active: --active, model, target, key })
      }
      text = JSON.stringify({
        items: items.map(({ key, name, description }) => ({
          key,
          status: 'translated',
          title: '译文 ' + name,
          description: description ? '模拟译文 ' + target + ' ' + model : '',
        })),
      })
    } else {
      const raw = messages.at(-1)?.content
      const issue = messages
        .filter((m) => m.role === 'user')
        .flatMap((m) => m.content)
        .findLast((x) => x.type === 'text' && x.text.startsWith('CAP_REQUEST '))
      const key = issue?.text ?? input
      const namespace = /mcp__wc_[a-f0-9]+__ping/g
      log({
        event: 'prompt',
        names: (options.tools ?? []).map((t) => t.name),
        key: key.slice(0, 64),
        sdk: [
          ...new Set(
            JSON.stringify([
              system,
              ...messages.filter((m) => m.role !== 'user').map((m) => m.content),
            ]).match(namespace) ?? [],
          ),
        ],
        sessionId: options.sessionId,
        toolResult: messages.at(-1)?.role === 'tool' ? JSON.stringify(raw).slice(0, 130) : undefined,
      })
      if (issue && key.includes('CALL') && !seen.has(key)) {
        seen.add(key)
        const [, command, tool] = key.split(' ')
        const ptc = command.endsWith('CALL_PTC')
        const call = ptc
          ? {
              name: 'run_code',
              arguments: JSON.stringify({
                code: 'console.log(await tools[' + JSON.stringify(tool) + ']({}));',
                description: 'Invoke synthetic test MCP',
              }),
            }
          : { name: tool, arguments: '{}' }
        yield { type: 'block-end', index: 0, block: { type: 'tool-call', id: crypto.randomUUID(), ...call } }
        if (command.startsWith('HOLD_')) {
          // The call was already emitted. Only finish after a concurrent policy change.
          const release = process.env.DSH_HOME + '/release'
          log({ event: 'issued' })
          for (let i = 0; i < 300 && !existsSync(release); i++) await wait(25, null, { signal })
          if (!existsSync(release)) throw Error('pending fixture timed out')
        }
        yield { type: 'finish', reason: { kind: 'tool-calls' } }
        return
      }
    }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}
export function apply(ctx) {
  ctx.llm.registerAdapter(['cap-local'], new Adapter())
}
