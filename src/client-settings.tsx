import type { PageProps, Pool, TextItem, Entry, TranslationResponse } from './client-contract.js'
import type { TranslationResult } from './types.js'
import { tr, messageText } from './client-locale.js'
import type { View } from './http-api.js'
import { AccessUnavailable, request, requestState, translationTask } from './client-api.js'
import { sharedOwners } from './ownership.js'
import { createControls } from './client-controls.js'
import { createLibrary } from './client-library.js'
type Native = typeof import('@deepseek-ai/dsh-client-ui-primitives')
type ReactHost = typeof import('react')
export function createSettings(React: ReactHost, native: Native) {
  const { Toggle, ScopeSelect, RuleSelect } = createControls(React, native)
  const { Library, useLibraryExpansion, makeTab } = createLibrary(React, native)
  const {
    Button,
    Input,
    SegmentedTabs,
    Toast,
    Tooltip,
    Modal,
    IconWarningOutlineRegular,
    IconSettingsOutlineRegular,
  } = native
  const statusLabels: Record<string, string> = {
    get connected() {
      return tr('已连接')
    },
    get 'connected-no-tools'() {
      return tr('已连接／暂无工具')
    },
    get connecting() {
      return tr('连接中')
    },
    get reconnecting() {
      return tr('正在重新连接')
    },
    get 'native-disabled'() {
      return tr('已在 DSH 原生设置中停用')
    },
    get 'waiting-credentials'() {
      return tr('等待凭据')
    },
    get 'waiting-authorization'() {
      return tr('等待授权')
    },
    get error() {
      return tr('连接失败，请检查源配置或重新启用')
    },
    get disconnected() {
      return tr('未连接')
    },
    get native() {
      return tr('DSH 原生连接')
    },
    get configured() {
      return tr('原生配置／未发现工具')
    },
  }
  function CapabilitySettings({
    getModelContext,
    modelContextKey,
    modelBinding,
    modelFallback,
    registeredWorkspaces,
    languageTarget,
    saveLanguageTarget,
    uiLocale,
  }: PageProps) {
    const [shared, setShared] = React.useState<{ action: Record<string, unknown>; owners: string[] } | null>(
      null,
    )
    const [workspace, setWorkspace] = React.useState(''),
      [view, setView] = React.useState<View | null>(null)
    const [tab, setTab] = React.useState('all'),
      [search, setSearch] = React.useState(''),
      [error, setError] = React.useState('')
    const [operating, setBusy] = React.useState(false),
      [loading, setLoading] = React.useState(true),
      [message, setMessage] = React.useState(''),
      [path, setPath] = React.useState('')
    const [settingsTab, setSettingsTab] = React.useState<string | null>(null),
      [translationKey, setTranslationKey] = React.useState('')
    const [mode, changeMode] = React.useState(() => {
      try {
        return localStorage.getItem('capabilityDesk.libraryView') === 'flat' ? 'flat' : 'tree'
      } catch {
        return 'tree'
      }
    })
    function setMode(value: string) {
      changeMode(value)
      try {
        localStorage.setItem('capabilityDesk.libraryView', value)
      } catch {}
    }
    const expansion = useLibraryExpansion()
    const settingsButton = React.useRef<HTMLButtonElement>(null)
    function closeSettings() {
      setSettingsTab(null)
      requestAnimationFrame(() => settingsButton.current?.focus({ preventScroll: true }))
    }
    const busy = operating || loading
    const [progress, setProgress] = React.useState(''),
      [showTranslation, setShowTranslation] = React.useState(true)
    const translating = React.useRef<Pool | null>(null),
      mutation = React.useRef(0)
    const [translationJobs, setTranslationJobs] = React.useState(new Map<string, string>())
    const [targetDraft, setTargetDraft] = React.useState(languageTarget)
    React.useEffect(() => {
      setTargetDraft(languageTarget)
    }, [languageTarget])
    const getTranslationContext = () => ({ ...getModelContext(), targetLanguage: languageTarget, uiLocale })
    const epoch = React.useRef(0),
      locked = React.useRef(false),
      revision = React.useRef<number | null>(null)
    function reportFailure(cause: unknown) {
      if (cause instanceof AccessUnavailable) {
        // No conditional request may reuse a previously authorized view.
        ++mutation.current
        revision.current = null
        setShared(null)
        setView(null)
        setLoading(true)
      }
      setError(messageText(cause))
    }
    React.useEffect(() => {
      setShared(null)
      const current = ++epoch.current
      setLoading(true)
      setError('')
      setBusy(false)
      locked.current = false
      setProgress('')
      setTranslationJobs(new Map())
      const pool: Pool = {
        jobs: new Map(),
        queue: [],
        active: 0,
        cancelled: false,
        total: 0,
        completed: 0,
        skipped: 0,
        failed: 0,
      }
      translating.current = pool
      const controller = new AbortController()
      let inFlight = false
      let validator: string | undefined
      let validatedVersion = -1
      async function load() {
        if (inFlight || locked.current || pool.jobs.size || controller.signal.aborted) return
        inFlight = true
        const version = mutation.current
        try {
          const context = getTranslationContext()
          const params = new URLSearchParams({
            workspace,
            targetLanguage: languageTarget,
            uiLocale,
            ...(context.sessionId ? { sessionId: context.sessionId } : {}),
            ...(context.selection
              ? { provider: context.selection.provider, model: context.selection.model }
              : {}),
          })
          const result = await requestState(
            params,
            controller.signal,
            version === validatedVersion ? validator : undefined,
          )
          if (!result) return
          if (epoch.current !== current || locked.current || pool.jobs.size || mutation.current !== version)
            return
          validator = result.validator
          validatedVersion = version
          const { data } = result
          revision.current = data.revision
          setView(data)
          setLoading(false)
        } catch (cause) {
          if (epoch.current === current && mutation.current === version) reportFailure(cause)
        } finally {
          inFlight = false
        }
      }
      load()
      const refreshVisible = () => {
        if (!document.hidden) load()
      }
      const timer = setInterval(refreshVisible, 4000)
      document.addEventListener('visibilitychange', refreshVisible)
      return () => {
        ++epoch.current
        controller.abort()
        clearInterval(timer)
        document.removeEventListener('visibilitychange', refreshVisible)
        pool.cancelled = true
        for (const job of pool.jobs.values()) job.cancel.abort()
        pool.queue.length = 0
      }
    }, [workspace, languageTarget, uiLocale, modelContextKey, modelBinding])
    async function action(value: Record<string, unknown>) {
      if (locked.current || busy || !view) return
      const owners = sharedOwners(view.workspaces, workspace, value)
      if (owners.length && !value.confirmShared) {
        setShared({ action: value, owners })
        return false
      }
      const current = epoch.current
      ++mutation.current
      locked.current = true
      setBusy(true)
      setError('')
      setMessage('')
      try {
        const data = await request('/action', {
          workspace,
          revision: revision.current,
          ...getTranslationContext(),
          ...value,
        })
        if (epoch.current === current) {
          revision.current = data.revision
          setView(data)
          setMessage(
            value.action === 'refresh'
              ? tr('发现列表已刷新。')
              : value.action === 'library'
                ? tr('已保存。')
                : tr('已保存，当前及后续 Agent 调用即时使用新规则。'),
          )
        }
        if (epoch.current !== current) return false
        if (value.action === 'workspace') {
          setPath('')
          setWorkspace(data.workspace)
        }
        return true
      } catch (cause) {
        if (epoch.current === current) reportFailure(cause)
      } finally {
        if (epoch.current === current) {
          locked.current = false
          setBusy(false)
        }
      }
    }
    const button = (
      text: React.ReactNode,
      onClick: React.MouseEventHandler<HTMLButtonElement>,
      options: React.ComponentProps<typeof Button> = {},
    ) => (
      <Button variant={'outline'} onClick={onClick} disabled={busy} {...options}>
        {text}
      </Button>
    )
    const tabId = React.useId(),
      panelId = 'wc-panel-' + tabId
    const settingsId = React.useId(),
      settingsPanel = settingsId + '-panel'
    const workspaceOptions = React.useMemo(() => {
      const options = new Map((view?.workspaces ?? []).map((item) => [item.path, item]))
      // The sidebar's live store wins over older HTTP responses, including polling in flight.
      // Group live rows by directory, including aliases before the next HTTP poll.
      const byPath = Map.groupBy(registeredWorkspaces, (row) => row.path)
      for (const [path, owners] of byPath) {
        const titles = owners.map((row) => row.title).filter(Boolean)
        if (titles.length)
          options.set(path, {
            path,
            title: titles.join(' / ') + (owners.length > 1 ? tr('（共用目录规则）') : ''),
          })
      }
      return options
    }, [view?.workspaces, registeredWorkspaces, uiLocale])
    const query = search.trim().toLowerCase()
    const searchIndex = React.useMemo(() => {
      const nodes = new Map((view?.library ?? []).map((node) => [node.id, node]))
      return (['skills', 'mcp'] as const).flatMap<Omit<Entry, 'match'> & { terms: string[] }>((kind) =>
        (view?.[kind] ?? []).map((item) => {
          const id = !('id' in item) ? 'skill:' + item.name : 'mcp:' + item.id
          const fields = [
            item.name,
            item.description,
            'path' in item ? item.path : '',
            item.source,
            'workspace' in item ? item.workspace : '',
            item.translation?.title,
            item.translation?.description,
          ]
          const locations = item.locations ?? []
          const labels = locations.map((location) => {
            const workspaceTitle =
              workspaceOptions.get(location.workspace)?.title ||
              location.workspace.split(/[\\/]/).filter(Boolean).at(-1)
            fields.push(
              workspaceTitle,
              location.workspace,
              location.app,
              location.shortPath,
              location.path,
              location.target,
            )
            return [workspaceTitle || location.app, location.shortPath].filter(Boolean).join(' · ')
          })
          const sourceHint =
            (labels[0] || tr('已注册来源')) + (labels.length > 1 ? ' · +' + (labels.length - 1) : '')
          for (let parent = nodes.get(id)?.parent; parent; parent = nodes.get(parent)?.parent) {
            const folder = nodes.get(parent)
            fields.push(folder?.name, folder?.description)
          }
          return {
            id,
            kind,
            item,
            sourceHint,
            terms: fields.flatMap((text) => (text ? [text.toLowerCase()] : [])),
          }
        }),
      )
    }, [view, workspaceOptions, uiLocale])
    const entries = React.useMemo<Entry[]>(
      () =>
        searchIndex.map(({ terms, ...row }) => ({
          ...row,
          match: !query || terms.some((term) => term.includes(query)),
        })),
      [query, searchIndex],
    )
    const translationItems = React.useMemo(
      () =>
        entries
          .filter((row) => row.match && (tab === 'all' || tab === row.kind))
          .flatMap(({ id, item }) => [
            { key: id, item, name: item.name },
            ...('toolDetails' in item ? item.toolDetails : []).map((tool) => ({
              key: 'tool:' + tool.name,
              item: tool,
              name: item.name + ' › ' + tool.name,
            })),
          ]),
      [entries, tab],
    )
    const selectedTranslation =
      translationItems.find((row) => row.key === translationKey) ?? translationItems[0]
    function translate(keys: string[], { force = false, clear = false } = {}) {
      const pool = translating.current!
      if (!pool || !view) return
      if (locked.current || busy || !keys.length || !pool || pool.cancelled) return
      if (!pool.jobs.size) {
        pool.total = 0
        pool.completed = 0
        pool.skipped = 0
        pool.failed = 0
      }
      const current = epoch.current,
        context = getTranslationContext()
      setError('')
      setMessage('')
      ++mutation.current
      for (const key of new Set(keys)) {
        if (pool.jobs.has(key)) continue
        const job = { key, force, clear, context, workspace, cancel: new AbortController(), status: 'queued' }
        pool.jobs.set(key, job)
        pool.queue.push(job)
        pool.total++
      }
      function publish() {
        if (pool.cancelled || epoch.current !== current) return
        setTranslationJobs(new Map([...pool.jobs].map(([key, job]) => [key, job.status])))
        setProgress(
          pool.jobs.size
            ? tr('翻译任务：{p0} 项处理中 · {p1} 项排队 · 已完成 {p2}/{p3}', {
                p0: pool.active,
                p1: pool.queue.length,
                p2: pool.completed,
                p3: pool.total,
              })
            : '',
        )
      }
      function mergeTranslation(data: View, key: string) {
        // Concurrent responses carry snapshots: merge only this item's translation,
        // preserving rules and other completed translations from newer responses.
        const targets = new Map<string, TranslationResult | null | undefined>()
        for (const item of data.skills) targets.set('skill:' + item.name, item.translation)
        for (const item of data.mcp) {
          targets.set('mcp:' + item.id, item.translation)
          for (const tool of item.toolDetails ?? []) targets.set('tool:' + tool.name, tool.translation)
        }
        setView(
          (previous) =>
            previous && {
              ...previous,
              skills: previous.skills.map((item) =>
                key === 'skill:' + item.name ? { ...item, translation: targets.get(key) ?? null } : item,
              ),
              mcp: previous.mcp.map((item) => ({
                ...item,
                ...(key === 'mcp:' + item.id ? { translation: targets.get(key) ?? null } : {}),
                toolDetails: item.toolDetails?.map((tool) =>
                  key === 'tool:' + tool.name ? { ...tool, translation: targets.get(key) ?? null } : tool,
                ),
              })),
            },
        )
      }
      function pump() {
        if (pool.cancelled || epoch.current !== current) return
        while (pool.active < 8 && pool.queue.length) {
          const job = pool.queue.shift()!
          pool.active++
          job.status = job.clear ? 'clearing' : 'translating'
          ;(job.clear
            ? request<TranslationResponse>(
                '/translation/clear',
                { workspace: job.workspace, ...job.context, keys: [job.key] },
                job.cancel.signal,
              )
            : translationTask(
                { workspace: job.workspace, ...job.context, force: job.force, keys: [job.key] },
                job.cancel.signal,
              )
          )
            .then((result) => {
              if (pool.cancelled || epoch.current !== current) return
              mergeTranslation(result.view, job.key)
              pool.skipped += result.skipped ?? 0
              if (!job.clear) setShowTranslation(true)
            })
            .catch((cause) => {
              if (!pool.cancelled && epoch.current === current && cause.name !== 'AbortError') {
                pool.failed++
                setError(messageText(cause))
              }
            })
            .finally(() => {
              pool.active--
              pool.completed++
              pool.jobs.delete(job.key)
              if (pool.cancelled || epoch.current !== current) return
              pump()
              publish()
              if (!pool.jobs.size && !pool.failed)
                setMessage(
                  job.clear && pool.total === 1
                    ? tr('已去除翻译，恢复原文。')
                    : tr('已处理 {p0} 条，{p1} 条已是目标语言 · {p2}', {
                        p0: pool.completed,
                        p1: pool.skipped,
                        p2: view!.translation.target.label,
                      }),
                )
            })
        }
        publish()
      }
      pump()
    }
    function translateIcon() {
      return (
        <svg
          width={18}
          height={18}
          viewBox={'0 0 24 24'}
          fill={'none'}
          stroke={'currentColor'}
          strokeWidth={1.7}
          strokeLinecap={'round'}
          strokeLinejoin={'round'}
          aria-hidden={true}
        >
          {<path d={'M2 5h12M7 2v3m-3 3 6 6M12 5c-1 4-4 7-8 9m8 8 5-10 5 10m-8-4h6'} />}
        </svg>
      )
    }
    function translationActions(item: TextItem, key: string) {
      if (!view) return null
      const state = translationJobs.get(key),
        pending = !!state
      const unavailable = !view.translation.available
        ? messageText(view.translation.error || tr('请先选择模型'))
        : null
      const hint =
        state === 'queued'
          ? tr('已加入翻译队列')
          : pending
            ? tr('正在处理此项…')
            : (unavailable ?? tr('使用当前模型重新翻译并更新缓存'))
      const clearHint = tr('去除该项目标语言的翻译缓存并恢复原文')
      return (
        <div className={'wc-translation-actions'} data-translation-state={state ?? 'idle'}>
          {
            <Tooltip label={clearHint} portal={true} side={'bottom'} delayMs={400}>
              {button(
                <svg
                  width={18}
                  height={18}
                  viewBox={'0 0 24 24'}
                  fill={'none'}
                  stroke={'currentColor'}
                  strokeWidth={1.7}
                  strokeLinecap={'round'}
                  strokeLinejoin={'round'}
                  aria-hidden={true}
                >
                  {<path d={'m16 3 5 5-11 11H5l-3-3L16 3Zm-9 8 7 7M9 21h13'} />}
                </svg>,
                () => translate([key], { clear: true }),
                {
                  variant: 'ghost',
                  size: 'sm',
                  className: 'wc-clear-translation-icon',
                  disabled: busy || pending || !item.translation,
                  'aria-label': tr('去除翻译 ') + item.name,
                  title: clearHint,
                },
              )}
            </Tooltip>
          }
          {
            <Tooltip label={hint} portal={true} side={'bottom'} delayMs={400}>
              {button(translateIcon(), () => translate([key], { force: true }), {
                variant: item.translation?.status === 'translated' && showTranslation ? 'toolbar' : 'ghost',
                size: 'sm',
                className: 'wc-translate-icon',
                disabled: busy || pending || !view.translation.available,
                'aria-busy': pending,
                'aria-label': tr('重新翻译 ') + item.name,
                title: hint,
              })}
            </Tooltip>
          }
        </div>
      )
    }
    function description(item: TextItem) {
      const translated =
        showTranslation && item.translation?.status !== 'same_language' ? item.translation : null
      return (
        <React.Fragment>
          {translated?.title && translated.title !== item.name && (
            <p className={'wc-translated-title'}>{translated.title}</p>
          )}
          {translated?.description ? (
            <React.Fragment>
              {<p className={'wc-description wc-translated'}>{translated.description}</p>}
              {
                <details className={'wc-source'}>
                  {<summary>{tr('查看原文')}</summary>}
                  {<p className={'wc-description'}>{item.description}</p>}
                </details>
              }
            </React.Fragment>
          ) : (
            item.description && <p className={'wc-description'}>{item.description}</p>
          )}
          {item.translation?.status === 'same_language' && <p className={'wc-muted'}>{tr('已是目标语言')}</p>}
        </React.Fragment>
      )
    }
    function renderItem({ id, item, kind, sourceHint }: Entry, showSource = true) {
      if (!view) return null
      const isMcp = 'id' in item,
        key = isMcp ? item.id : item.name
      const foreign = isMcp && item.workspace && workspace !== item.workspace
      const select = (
        <RuleSelect
          label={item.name + tr(' 规则')}
          value={item.rule === null ? 'inherit' : String(item.rule)}
          disabled={busy || !!view.error || !!foreign}
          options={[
            { id: 'inherit', label: workspace ? tr('继承全局') : tr('使用默认') },
            { id: 'true', label: tr('启用') },
            { id: 'false', label: tr('禁用') },
          ]}
          onChange={(value) =>
            action({ action: 'rule', kind, key, value: value === 'inherit' ? null : value === 'true' })
          }
        />
      )
      return (
        <article className={'wc-card'} key={key} data-capability={key}>
          {
            <div className={'wc-row'}>
              {
                <div className={'wc-entry-heading'}>
                  {<strong className={'wc-name'}>{item.name}</strong>}
                  {showSource && (
                    <small className={'wc-source-hint'} title={sourceHint}>
                      {sourceHint}
                    </small>
                  )}
                </div>
              }
              {
                <span className={'wc-badge ' + (item.enabled ? 'wc-on' : 'wc-off')}>
                  {item.enabled
                    ? tr('可用')
                    : isMcp && item.requested && !item.approved
                      ? tr('待批准')
                      : tr('已禁用')}
                </span>
              }
              {select}
            </div>
          }
          {description(item)}
          {foreign && <p className={'wc-muted'}>{tr('切换到该来源工作区后可设置。')}</p>}
          {item.blockedBy && (
            <p className={'wc-muted'}>{tr('已随文件夹「{p0}」停用', { p0: item.blockedBy })}</p>
          )}
          {'mixedOfficeRules' in item && item.mixedOfficeRules && (
            <p className={'wc-muted'}>{tr('旧 Office 格式的权限不同。请选择统一的 Office 规则。')}</p>
          )}
          {isMcp && (
            <React.Fragment>
              {<p className={'wc-muted'}>{item.transport + ' · ' + item.launch}</p>}
              {<p className={'wc-muted'}>{statusLabels[item.status] + ' · ' + item.tools + tr(' 个工具')}</p>}
              {item.toolDetails?.length > 0 && (
                <details>
                  {<summary>{tr('工具说明 (') + item.toolDetails.length + ')'}</summary>}
                  {
                    <div className={'wc-tools'}>
                      {item.toolDetails.map((tool) => (
                        <div className={'wc-tool'} key={tool.name}>
                          {<p className={'wc-name'}>{tool.name}</p>}
                          {description(tool)}
                          {translationActions(tool, 'tool:' + tool.name)}
                        </div>
                      ))}
                    </div>
                  }
                </details>
              )}
              {item.envNames?.length > 0 && (
                <p className={'wc-source'}>{tr('环境变量名称：') + item.envNames.join('、')}</p>
              )}
              {item.problem && <p className={'wc-error'}>{item.problem}</p>}
              {!item.native &&
                !item.approved &&
                item.valid &&
                !foreign &&
                button(
                  tr('批准配置并启用连接'),
                  () =>
                    action({
                      action: 'approve',
                      kind: 'mcp',
                      key,
                      value: true,
                      fingerprint: item.fingerprint,
                    }),
                  { variant: 'primary', disabled: busy || !!view.error },
                )}
              {item.approved && !item.native && (
                <p className={'wc-source'}>{tr('此配置已批准；修改源配置后需要重新批准。')}</p>
              )}
            </React.Fragment>
          )}
          {workspace && (
            <p className={'wc-source'}>
              {tr('全局：') +
                (item.global ? tr('启用') : tr('禁用')) +
                (item.rule === null ? tr(' · 当前继承全局') : tr(' · 当前使用工作区规则'))}
            </p>
          )}
          {
            <div className={'wc-item-footer'}>
              {
                <details className={'wc-source wc-item-path'}>
                  {<summary>{tr('完整来源')}</summary>}
                  {(item.locations?.some((location) => location.path)
                    ? item.locations.filter((location) => location.path)
                    : [{ path: 'path' in item ? item.path || item.source : item.source, target: undefined }]
                  ).map((location, index) => (
                    <div key={index}>
                      {<p>{location.path}</p>}
                      {location.target && <p>{'↳ ' + location.target}</p>}
                    </div>
                  ))}
                </details>
              }
              {translationActions(item, id)}
            </div>
          }
        </article>
      )
    }
    return (
      <section className={'wc-page'}>
        {shared && (
          <Modal
            open
            title={tr('确认共用目录授权')}
            closeLabel={tr('关闭')}
            onClose={() => setShared(null)}
            footer={
              <div className="wc-preferences-footer">
                <Button variant="outline" onClick={() => setShared(null)}>
                  {tr('取消')}
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setShared(null)
                    void action({ ...shared.action, confirmShared: shared.owners })
                  }}
                >
                  {tr('应用到共用目录')}
                </Button>
              </div>
            }
          >
            <p>{tr('该目录的规则将同时应用到以下工作区。')}</p>
            <p>{workspace}</p>
            <ul>
              {view?.workspaces
                .find((w) => w.path === workspace)
                ?.registrations?.map((r) => (
                  <li key={r.workspaceId}>
                    {r.title} · {r.workspaceId}
                  </li>
                ))}
            </ul>
          </Modal>
        )}
        {error && (
          <Toast
            key={error}
            text={messageText(error)}
            icon={<IconWarningOutlineRegular size={16} />}
            holdMs={6000}
            onDone={() => setError('')}
          />
        )}
        {view?.error && (
          <p className={'wc-error'} role={'alert'}>
            {messageText(view.error)}
          </p>
        )}
        {message && (
          <Toast key={message} text={messageText(message)} tone={'success'} onDone={() => setMessage('')} />
        )}
        {progress && <Toast text={messageText(progress)} holdMs={90000} onDone={() => {}} />}
        {
          <div className={'wc-section'}>
            {<h2>{tr('Skill 与 MCP')}</h2>}
            {
              <div className={'wc-settings-link'}>
                {<p className={'wc-muted'}>{tr('设置列表显示、默认启用规则、扫描来源与翻译。')}</p>}
                {button(tr('设置'), () => setSettingsTab('general'), {
                  ref: settingsButton,
                  disabled: !view,
                  variant: 'ghost',
                  size: 'sm',
                  icon: <IconSettingsOutlineRegular size={16} />,
                  'aria-haspopup': 'dialog',
                })}
              </div>
            }
            {
              <div className={'wc-row wc-scope-controls'}>
                {
                  <div className={'wc-grow wc-scope-field'}>
                    {<span>{tr('规则范围')}</span>}
                    {
                      <ScopeSelect
                        value={workspace}
                        disabled={busy}
                        workspaces={[...workspaceOptions.values()].sort((a, b) =>
                          a.path.localeCompare(b.path),
                        )}
                        onChange={setWorkspace}
                      />
                    }
                  </div>
                }
                {button(tr('重新发现'), () => action({ action: 'refresh' }), { disabled: busy || !view })}
              </div>
            }
            {
              <div className={'wc-workspace-add'}>
                {<span className={'wc-muted'}>{tr('添加已有目录的工作区规则')}</span>}
                {
                  <div className={'wc-row'}>
                    {
                      <Input
                        className={'wc-grow wc-input'}
                        aria-label={tr('工作区绝对路径')}
                        placeholder={tr('/home/用户名/项目')}
                        value={path}
                        onChange={(event) => setPath(event.target.value)}
                      />
                    }
                    {button(tr('添加工作区'), () => action({ action: 'workspace', workspace: path }), {
                      disabled: busy || !view || !path.startsWith('/'),
                    })}
                  </div>
                }
              </div>
            }
            {view ? (
              <React.Fragment>
                {
                  <Library
                    view={view}
                    workspace={workspace}
                    tab={tab}
                    setTab={setTab}
                    search={search}
                    setSearch={setSearch}
                    entries={entries}
                    mode={mode}
                    setMode={setMode}
                    renderItem={renderItem}
                    action={action}
                    busy={busy || !!view.error}
                    panelId={panelId}
                    tabId={tabId}
                    error={error}
                    expansion={expansion}
                  />
                }
                {view.issues.length > 0 && (
                  <details>
                    {<summary>{tr('发现过程中的问题 (') + view.issues.length + ')'}</summary>}
                    {view.issues.map((item) => (
                      <p className={'wc-source'} key={item.source}>
                        {item.source + '：' + item.message}
                      </p>
                    ))}
                  </details>
                )}
                {!view.complete && (
                  <p className={'wc-muted'}>{tr('部分 Skill 目录尚未完成扫描，请重新发现。')}</p>
                )}
                {
                  <p className={'wc-muted'}>
                    {tr(
                      '这些规则控制 Agent 的 Skill 加载和 MCP 调用；源文件不会被修改。设置已持久保存，服务重启后仍然有效。',
                    )}
                  </p>
                }
              </React.Fragment>
            ) : (
              <p className={'wc-muted'}>{tr('正在读取能力列表…')}</p>
            )}
          </div>
        }
        {settingsTab && view && (
          <Modal
            open={true}
            title={tr('Skill 与 MCP 设置')}
            closeLabel={tr('关闭')}
            onClose={closeSettings}
            className={'wc-preferences-dialog'}
            contentClassName={'wc-preferences-content'}
            footer={
              <div className={'wc-preferences-footer'}>
                {
                  <Button variant={'outline'} onClick={closeSettings}>
                    {tr('完成')}
                  </Button>
                }
              </div>
            }
          >
            {
              <SegmentedTabs
                label={tr('设置分类')}
                size={'sm'}
                value={settingsTab}
                onChange={setSettingsTab}
                items={[
                  makeTab('general', tr('常规'), settingsId, settingsPanel),
                  makeTab('translation', tr('翻译'), settingsId, settingsPanel),
                ]}
              />
            }
            {
              <div
                className={'wc-preferences'}
                key={settingsTab}
                id={settingsPanel}
                role={'tabpanel'}
                aria-labelledby={settingsId + '-' + settingsTab}
              >
                {settingsTab === 'general' ? (
                  <React.Fragment>
                    {
                      <section>
                        {<h3>{tr('列表显示')}</h3>}
                        {
                          <div className={'wc-card wc-defaults'}>
                            {
                              <Toggle
                                label={tr('记住列表展开状态')}
                                checked={expansion.remember}
                                onChange={(remember) => expansion.change({ remember })}
                              />
                            }
                            {
                              <div className={'wc-start-setting'}>
                                {
                                  <span>
                                    {tr('下次打开文件夹时')}
                                    {<small className={'wc-muted'}>{tr('关闭记忆后生效。')}</small>}
                                  </span>
                                }
                                {
                                  <div
                                    className={'wc-modes'}
                                    role={'group'}
                                    aria-label={tr('下次打开文件夹时')}
                                  >
                                    {(
                                      [
                                        [true, tr('全部展开')],
                                        [false, tr('全部收起')],
                                      ] as const
                                    ).map(([startExpanded, label]) => (
                                      <Button
                                        key={label}
                                        type={'button'}
                                        size={'sm'}
                                        variant={'ghost'}
                                        disabled={expansion.remember}
                                        aria-pressed={expansion.startExpanded === startExpanded}
                                        onClick={() => expansion.change({ startExpanded })}
                                      >
                                        {label}
                                      </Button>
                                    ))}
                                  </div>
                                }
                              </div>
                            }
                          </div>
                        }
                      </section>
                    }
                    {
                      <section>
                        {<h3>{tr('默认启用规则')}</h3>}
                        {<p className={'wc-muted'}>{tr('适用于继承全局默认值的条目。')}</p>}
                        {
                          <div className={'wc-card wc-defaults'}>
                            {(['skills', 'mcp'] as const).map((kind) => (
                              <Toggle
                                key={kind}
                                label={
                                  kind === 'skills'
                                    ? tr('新发现的 Skill 默认启用')
                                    : tr('已批准的 MCP 默认启用')
                                }
                                checked={view.defaults[kind]}
                                disabled={busy || !!view.error}
                                onChange={(value) =>
                                  action({ action: 'defaults', scope: 'global', kind, value })
                                }
                              />
                            ))}
                          </div>
                        }
                      </section>
                    }
                    {
                      <section>
                        {<h3>{tr('来源扫描')}</h3>}
                        {
                          <div className={'wc-card'}>
                            {
                              <Toggle
                                label={tr('自动扫描 DSH 的 Skill 目录（全局）')}
                                checked={view.discovery.includeDshSkills !== false}
                                disabled={busy || !!view.error}
                                onChange={(value) => action({ action: 'discovery', source: 'dsh', value })}
                              />
                            }
                            {
                              <p className={'wc-muted'}>
                                {tr('读取 DSH 用户目录和当前工作区的 .dsh/skills。')}
                              </p>
                            }
                            {
                              <Toggle
                                label={tr('扫描其他应用的 Skill / MCP（全局）')}
                                checked={view.discovery.includeExternal}
                                disabled={busy || !!view.error}
                                onChange={(value) =>
                                  action({ action: 'discovery', source: 'external', value })
                                }
                              />
                            }
                            {
                              <p className={'wc-muted'}>
                                {tr(
                                  '可选读取 CC Switch 共享 Skill 目录，以及 Codex、Claude、Cursor 配置。扫描只读取来源；新能力默认禁用，MCP 首次连接仍需批准。',
                                )}
                              </p>
                            }
                          </div>
                        }
                      </section>
                    }
                  </React.Fragment>
                ) : (
                  <section aria-label={tr('翻译')}>
                    {
                      <div className={'wc-card'}>
                        {
                          <form
                            className={'wc-row wc-language-controls'}
                            onSubmit={async (event) => {
                              event.preventDefault()
                              if (busy) return
                              setBusy(true)
                              setError('')
                              setMessage('')
                              try {
                                await saveLanguageTarget(targetDraft)
                                setMessage(tr('翻译目标语言已保存。'))
                              } catch (cause) {
                                setError(messageText(cause))
                              } finally {
                                setBusy(false)
                              }
                            }}
                          >
                            {
                              <label className={'wc-grow wc-field'}>
                                {tr('翻译成')}
                                {
                                  <Input
                                    className={'wc-input wc-language-input'}
                                    value={targetDraft}
                                    maxLength={160}
                                    list={'wc-language-targets'}
                                    aria-label={tr('翻译成')}
                                    placeholder={tr('跟随界面语言')}
                                    onChange={(event) => setTargetDraft(event.target.value)}
                                    disabled={busy}
                                  />
                                }
                              </label>
                            }
                            {
                              <datalist id={'wc-language-targets'}>
                                {[
                                  tr('简体中文'),
                                  tr('繁體中文'),
                                  'English',
                                  tr('日本語'),
                                  'Español',
                                  'Français',
                                  'Deutsch',
                                  'Русский',
                                  'Português',
                                ].map((value) => (
                                  <option key={value} value={value} />
                                ))}
                              </datalist>
                            }
                            {
                              <Button
                                variant={'outline'}
                                type={'submit'}
                                disabled={busy || targetDraft === languageTarget}
                              >
                                {tr('保存语言')}
                              </Button>
                            }
                          </form>
                        }
                        {
                          <p className={'wc-muted'}>
                            {tr('翻译模型：') +
                              ((getModelContext().selection ?? view.translation.model)
                                ? (getModelContext().selection ?? view.translation.model)?.model +
                                  (modelFallback
                                    ? tr('（会话模型不可用，跟随 DSH 当前默认模型）')
                                    : tr('（跟随当前界面）'))
                                : tr('请先选择模型'))}
                          </p>
                        }
                        {!view.translation.available && view.translation.error && (
                          <p className={'wc-muted'} role={'status'}>
                            {messageText(view.translation.error)}
                          </p>
                        )}
                        {
                          <Toggle
                            label={tr('显示译文')}
                            checked={showTranslation}
                            onChange={setShowTranslation}
                          />
                        }
                        {button(tr('翻译当前列表'), () => translate(translationItems.map((row) => row.key)), {
                          disabled: busy || !view.translation.available || !translationItems.length,
                        })}
                        {selectedTranslation && (
                          <details>
                            {<summary>{tr('单项翻译')}</summary>}
                            {
                              <div className={'wc-row wc-translation-picker'}>
                                {
                                  <label className={'wc-field wc-grow'}>
                                    {tr('选择条目')}
                                    {
                                      <select
                                        value={selectedTranslation.key}
                                        onChange={(e) => setTranslationKey(e.target.value)}
                                      >
                                        {translationItems.map((row) => (
                                          <option
                                            key={row.key}
                                            value={row.key}
                                            data-job={translationJobs.get(row.key)}
                                          >
                                            {row.name}
                                          </option>
                                        ))}
                                      </select>
                                    }
                                  </label>
                                }
                                {translationActions(selectedTranslation.item, selectedTranslation.key)}
                              </div>
                            }
                          </details>
                        )}
                        {
                          <p className={'wc-muted'}>
                            {tr(
                              '点击后使用当前界面所选模型翻译名称和说明，结果保存在本地缓存。同语默认保留原文，单项按钮可强制翻译。原始标识符和 Agent 调用保持不变。',
                            )}
                          </p>
                        }
                      </div>
                    }
                  </section>
                )}
              </div>
            }
          </Modal>
        )}
      </section>
    )
  }
  return CapabilitySettings
}
