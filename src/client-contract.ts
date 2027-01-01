import type { ComponentType, ReactNode } from 'react'
import type { Kind, Model, TranslationOptions, Workspace } from './types.js'
import type { View } from './http-api.js'

export type Listener = () => void
export interface Snapshot<T> {
  subscribe(listener: Listener): Listener
  getSnapshot(): T
}
export type Params = Record<string, unknown>
export type Translate = (key: string, params?: Params) => string
export interface ClientContext {
  effect(start: () => Listener, name: string): void
  locale: Snapshot<{ active: string }> & {
    register(ns: string, messages: Record<string, Record<string, string>>): Listener
    bind(ns: string): Translate
  }
  uiSession: { adapter: { current: Snapshot<{ readonly key: string | undefined }> } }
  modelDirectories: {
    directoryFor(id: string): { store: Snapshot<{ current: Model | null; routable: boolean | null }> }
  }
  workspaces: { list: Snapshot<{ items: readonly Registered[] }> }
  configForms: {
    get(key: string): Snapshot<{ value?: { translationTargetLanguage?: string } }> & {
      set(key: string, value: string): Promise<boolean>
    }
  }
  slots: {
    inject(name: string, provider: () => unknown): void
    register(
      meta: { name: string; locale: string; id: string; order: number; label: () => string },
      page: ComponentType,
    ): unknown
  }
}
interface Registered extends Workspace {
  workspaceId: string
  defaultEnvironmentId: string
}
export interface PageProps {
  getModelContext: () => TranslationOptions
  modelContextKey: string
  modelBinding: object | null
  modelFallback: boolean
  registeredWorkspaces: readonly Registered[]
  languageTarget: string
  uiLocale: string
  saveLanguageTarget: (value: string) => Promise<void>
}
interface Require {
  (name: 'react'): typeof import('react')
  (name: '@deepseek-ai/dsh-client-ui-primitives'): typeof import('@deepseek-ai/dsh-client-ui-primitives')
}
export interface ModuleLoader {
  load(options: {
    id: string
    factory: (require: Require) => { name: string; inject: string[]; apply: (context: ClientContext) => void }
  }): void
}

export type Skill = View['skills'][number]
export type Mcp = View['mcp'][number]
export type TextItem = Pick<Skill, 'name' | 'description' | 'translation'>
export interface Entry {
  id: string
  kind: Kind
  item: Skill | Mcp
  sourceHint: string
  match: boolean
}
export interface Editor {
  id: string
  parent: string
  operation: 'create' | 'edit' | 'move' | 'dissolve'
  name: string
  description: string
}
export interface Drop {
  target: string
  parent: string
  place: string
  anchor?: string
  after?: boolean
}
export interface Tree {
  expanded: boolean
  exceptions: string[]
  detail: string
}
export interface Expansion {
  remember: boolean
  startExpanded: boolean
  tree: Tree
}
export interface TranslationJob {
  key: string
  force: boolean
  clear: boolean
  context: TranslationOptions
  workspace: string
  cancel: AbortController
  status: string
}
export interface Pool {
  jobs: Map<string, TranslationJob>
  queue: TranslationJob[]
  active: number
  cancelled: boolean
  total: number
  completed: number
  skipped: number
  failed: number
}
export interface TranslationResponse {
  view: View
  skipped?: number
}
export interface LibraryProps {
  view: View
  workspace: string
  tab: string
  setTab: (tab: string) => void
  search: string
  setSearch: (query: string) => void
  entries: Entry[]
  mode: string
  setMode: (value: string) => void
  renderItem: (row: Entry, source?: boolean) => ReactNode
  action: (value: Record<string, unknown>) => Promise<boolean | undefined>
  busy: boolean
  panelId: string
  tabId: string
  error: string
  expansion: Expansion & { changeTree: (modify: (tree: Tree) => Tree) => void }
}
