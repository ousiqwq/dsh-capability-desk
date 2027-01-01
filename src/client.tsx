import { tr, NS, installLocale } from './client-locale.js'
import type { ClientContext, Listener, ModuleLoader } from './client-contract.js'
import { css } from './styles.js'
import { createSettings } from './client-settings.js'
declare global {
  interface Window {
    __ModuleLoader__: ModuleLoader
  }
}
window.__ModuleLoader__.load({
  id: 'dsh-plugin-workspace-capabilities',
  factory: (require) => {
    const React = require('react')
    const CapabilitySettings = React.memo(
      createSettings(React, require('@deepseek-ai/dsh-client-ui-primitives')),
    )
    function apply(ctx: ClientContext) {
      ctx.effect(() => installLocale(ctx), 'locale: dictionaries')
      ctx.effect(() => {
        const style = document.createElement('style')
        style.textContent = css
        document.head.appendChild(style)
        return () => style.remove()
      }, 'capabilities: styles')
      const languageForm = ctx.configForms.get('workspace-capabilities')
      const subscribeLanguage = (listener: Listener) => languageForm.subscribe(listener),
        languageSnapshot = () => languageForm.getSnapshot()
      const subscribeLocale = (listener: Listener) => ctx.locale.subscribe(listener),
        localeSnapshot = () => ctx.locale.getSnapshot()
      const subscribeWorkspaces = (listener: Listener) => ctx.workspaces.list.subscribe(listener)
      const getWorkspaceSnapshot = () => ctx.workspaces.list.getSnapshot()
      const subscribeSession = (listener: Listener) => ctx.uiSession.adapter.current.subscribe(listener),
        getSessionSnapshot = () => ctx.uiSession.adapter.current.getSnapshot()
      const emptyModel = { current: null, routable: null }
      function getModelContext() {
        const sessionId = ctx.uiSession.adapter.current.getSnapshot()?.key
        if (!sessionId) return {}
        try {
          const model = ctx.modelDirectories.directoryFor(sessionId).store.getSnapshot()
          if (model.routable === false) return {}
          const selection = model.current
          return { sessionId, ...(selection ? { selection } : {}) }
        } catch {
          return { sessionId }
        }
      }
      const saveLanguageTarget = async (value: string) => {
        if (!(await languageForm.set('translationTargetLanguage', value.trim())))
          throw new Error(tr('翻译目标语言未保存，请刷新后重试。'))
      }
      function Page() {
        const session = React.useSyncExternalStore(subscribeSession, getSessionSnapshot)
        const directory = React.useMemo(() => {
          try {
            return session?.key ? ctx.modelDirectories.directoryFor(session.key) : null
          } catch {
            return null
          }
          // A host reset can replace the binding and dispose its directory
          // without changing the durable session id.
        }, [session])
        const subscribeModel = React.useCallback(
            (listener: Listener) => directory?.store.subscribe(listener) ?? (() => {}),
            [directory],
          ),
          getModelSnapshot = React.useCallback(
            () => directory?.store.getSnapshot() ?? emptyModel,
            [directory],
          )
        const model = React.useSyncExternalStore(subscribeModel, getModelSnapshot)
        const modelContextKey = JSON.stringify([
          session?.key,
          model.current?.provider,
          model.current?.model,
          model.current?.reasoningEffort,
          model.routable === false,
        ])
        const snapshot = React.useSyncExternalStore(subscribeWorkspaces, getWorkspaceSnapshot)
        const language = React.useSyncExternalStore(subscribeLanguage, languageSnapshot),
          locale = React.useSyncExternalStore(subscribeLocale, localeSnapshot)
        return (
          <CapabilitySettings
            getModelContext={getModelContext}
            modelContextKey={modelContextKey}
            modelBinding={directory}
            modelFallback={model.routable === false}
            registeredWorkspaces={snapshot.items}
            languageTarget={language.value?.translationTargetLanguage ?? ''}
            saveLanguageTarget={saveLanguageTarget}
            uiLocale={locale.active}
          />
        )
      }
      ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            { name:'settings.section.icon', locale:NS, id:'workspace-capabilities', order:20, label:()=>'' },
            () => <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4.5A1.5 1.5 0 0 1 4.5 3H9a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4.5A1.5 1.5 0 0 1 3 8.5zM3 15a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM14 15a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1zM17.5 2q.5 4 4.5 4.5-4 .5-4.5 4.5Q17 7 13 6.5q4-.5 4.5-4.5z"/></svg>,
          ),
        );
      ctx.slots.inject('settings.section', () =>
        ctx.slots.register(
          {
            name: 'settings.section',
            locale: NS,
            id: 'workspace-capabilities',
            order: 20,
            label: () => tr('Skill 与 MCP'),
          },
          Page,
        ),
      )
    }
    return {
      name: 'workspace-capabilities-client',
      inject: ['slots', 'uiSession', 'modelDirectories', 'workspaces', 'configForms', 'locale'],
      apply,
    }
  },
})
