import { PolicyError } from './policy.js'
import { record, type Fields, type TranslationOptions } from './types.js'

export interface ApiInput extends Fields, TranslationOptions {
  workspace?: string
  action?: string
  id?: string
  operation?: string
  key?: string
}
export function decodeInput(value: unknown): ApiInput {
  const invalid = () => new PolicyError('请求参数无效。')
  if (!record(value)) throw invalid()
  for (const key of [
    'workspace',
    'action',
    'id',
    'operation',
    'key',
    'sessionId',
    'uiLocale',
    'targetLanguage',
  ]) {
    if (value[key] !== undefined && typeof value[key] !== 'string') throw invalid()
  }
  if (value.force !== undefined && typeof value.force !== 'boolean') throw invalid()
  if (value.selection !== undefined) {
    const s = value.selection
    if (
      !record(s) ||
      typeof s.provider !== 'string' ||
      typeof s.model !== 'string' ||
      (s.reasoningEffort !== undefined && typeof s.reasoningEffort !== 'string')
    )
      throw invalid()
  }
  // A transport request cannot supply a process-local cancellation primitive.
  if ('signal' in value) throw invalid()
  return value
}
