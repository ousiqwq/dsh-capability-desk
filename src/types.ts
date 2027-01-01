import type { SkillSummary } from '@deepseek-ai/dsh-skill'
export type Kind = 'skills' | 'mcp'
export type Rules = Record<Kind, Record<string, boolean>> & { folders?: Record<string, boolean> }
export interface LibraryNode {
  id: string
  parent: string
  name?: string
  description?: string
}
export interface Policy {
  version: 1
  revision: number
  library: LibraryNode[]
  defaults: Record<Kind, boolean>
  discovery: { includeExternal: boolean; includeDshSkills: boolean }
  global: Rules
  workspaces: Record<string, Rules>
  approvals: Record<string, string>
  blocked?: boolean
}
export interface Workspace {
  path: string
  title: string
  registrations?: Array<{ workspaceId: string; defaultEnvironmentId: string; title: string }>
}
export interface McpConfig {
  transport: 'stdio' | 'streamable-http'
  serverName: string
  command?: string
  args?: string[]
  env?: Record<string, string>
  cwd?: string
  url?: string
  headers?: Record<string, string>
  oauth?: Record<string, unknown> & { credentialKey: string }
  toolLoading?: 'eager' | 'on-demand'
  toolCallTimeoutMs?: number
  failOnStartupError?: boolean
  reconnect?: { enabled: boolean; initialDelayMs: number; maxDelayMs: number; maxAttempts: number }
}
export interface McpRow {
  id: string
  name: string
  description?: string
  workspace: string
  source: string
  namespace: string
  native: boolean
  external?: boolean
  problem?: string
  config?: McpConfig
  fingerprint: string
}
export type Origin = Pick<SkillSummary, 'source' | 'path' | 'resourceBase'> & { workspace?: string }
export interface ObservedSkill extends SkillSummary {
  workspace?: string
  workspaceSources?: Origin[]
}
export interface Model {
  provider: string
  model: string
  reasoningEffort?: string
}
export interface Target {
  label: string
  key: string
  followInterface: boolean
}
export interface TranslationOptions {
  selection?: Model
  sessionId?: string
  targetLanguage?: string
  uiLocale?: string
  signal?: AbortSignal
  force?: boolean
}
export interface TranslationItem {
  key: string
  name: string
  description: string
  kind: Kind
}
export interface TranslationResult {
  status?: 'translated' | 'same_language'
  title: string
  description: string
}
export type Translated = { translation?: TranslationResult | null; blockedBy?: string }
export type Fields = Record<string, unknown>
export const record = (value: unknown): value is Fields =>
  !!value && typeof value === 'object' && !Array.isArray(value)
export function codeOf(error: unknown) {
  return record(error) ? error.code : undefined
}
