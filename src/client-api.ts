import type { View } from './http-api.js'
import type { TranslationResponse } from './client-contract.js'
import { record } from './types.js'
import { tr } from './client-locale.js'
const BASE = '/workspace-capabilities/v1'
// Admission failures are answered by the host before the JSON route runs.
export class AccessUnavailable extends Error {}
async function readResult<T>(response: Response): Promise<T> {
  if (response.status === 401 || response.status === 403)
    throw new AccessUnavailable(tr('请使用受信任的 Harness 页面访问设置。'))
  const json = response.headers.get('content-type')?.toLowerCase().includes('application/json')
  if (!json) {
    if (response.status === 503) throw new AccessUnavailable(tr('身份验证服务暂不可用，请稍后重试。'))
    throw new Error(tr('操作未完成，请刷新后重试。'))
  }
  let value: unknown
  try {
    value = await response.json()
  } catch {
    throw new Error(tr('操作未完成，请刷新后重试。'))
  }
  if (!record(value)) throw new Error(tr('操作未完成，请刷新后重试。'))
  if (!response.ok) throw new Error(typeof value.error === 'string' ? value.error : tr('请求失败'))
  return value as T
}

export async function request<T = View>(path: string, value?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(BASE + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    ...(value === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }),
  })
  return readResult<T>(response)
}
// The validator lives only while a single settings scope is mounted. A
// different server or an older plugin can always return the full document.
export async function requestState(params: URLSearchParams, signal: AbortSignal, validator?: string) {
  const response = await fetch(BASE + '/state?' + params, {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    headers: validator ? { 'If-None-Match': validator } : {},
  })
  if (validator && response.status === 304) return
  const data = await readResult<View>(response)
  return { data, validator: response.headers.get('etag') ?? undefined }
}

export async function translationTask(value: object, signal: AbortSignal) {
  let id
  try {
    const created = await request<{ id: string }>('/translation/tasks', value, signal)
    id = created.id
    for (;;) {
      signal.throwIfAborted()
      const state = await request<{ status: string; result: TranslationResponse }>(
        '/translation/tasks?id=' + encodeURIComponent(id),
        undefined,
        signal,
      )
      if (state.status === 'done') return state.result
      await new Promise<void>((resolve, reject) => {
        const aborted = () => {
          clearTimeout(timer)
          reject(signal.reason)
        }
        const timer = setTimeout(() => {
          signal.removeEventListener('abort', aborted)
          resolve()
        }, 350)
        signal.addEventListener('abort', aborted, { once: true })
        if (signal.aborted) aborted()
      })
    }
  } catch (error) {
    throw error
  } finally {
    if (id)
      fetch(BASE + '/translation/cancel', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }).catch(() => {})
  }
}
