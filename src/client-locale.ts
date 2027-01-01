import type { Translate, ClientContext, Params } from './client-contract.js'
import { record } from './types.js'
import { zh, en as english } from './locales.js'
const en: Record<string, string> = english
export const NS = 'capabilityDesk'
let nativeTranslate: Translate | null = null
export function tr(key: string, params?: Params) {
  return nativeTranslate
    ? nativeTranslate(key, params)
    : params
      ? key.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
      : key
}
const escapePattern = (value: string) =>
  [...value]
    .map((c) =>
      c === String.fromCharCode(92) || '^$.*+?()[]{}|'.includes(c) ? String.fromCharCode(92) + c : c,
    )
    .join('')
const messagePatterns = Object.entries(zh).flatMap(([key, value]) =>
  [value, en[key]]
    .filter((text) => text && /\{p\d+\}/.test(text))
    .map((text) => ({
      key,
      names: [...text.matchAll(/\{(p\d+)\}/g)].map((match) => match[1]),
      pattern: new RegExp(
        '^' +
          text
            .split(/\{p\d+\}/)
            .map(escapePattern)
            .join('(.*?)') +
          '$',
        's',
      ),
    })),
)
export function messageText(value: unknown) {
  if (!value) return ''
  if (
    record(value) &&
    record(value.localized) &&
    typeof value.localized.key === 'string' &&
    record(value.localized.params)
  )
    return tr(value.localized.key, value.localized.params)
  const text = typeof value === 'string' ? value : value instanceof Error ? value.message : String(value)
  if (Object.hasOwn(zh, text)) return tr(text)
  const reverse = Object.keys(en).find((key) => en[key] === text)
  if (reverse) return tr(reverse)
  const prefix = text.match(/^(?:Error: |[A-Z_]+: )/)?.[0] ?? '',
    body = text.slice(prefix.length)
  if (Object.hasOwn(zh, body)) return prefix + tr(body)
  for (const row of messagePatterns) {
    const match = row.pattern.exec(body)
    if (match)
      return prefix + tr(row.key, Object.fromEntries(row.names.map((name, i) => [name, match[i + 1]])))
  }
  return text
}
export function installLocale(ctx: Pick<ClientContext, 'locale'>) {
  const release = ctx.locale.register(NS, { zh, en }),
    bound = ctx.locale.bind(NS)
  nativeTranslate = bound
  return () => {
    if (nativeTranslate === bound) {
      nativeTranslate = null
    }
    release()
  }
}
