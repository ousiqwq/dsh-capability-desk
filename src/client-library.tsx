import type { LibraryProps, Editor, Drop, Tree, Expansion, Entry } from './client-contract.js'
import type { Kind, LibraryNode } from './types.js'
import { tr, messageText } from './client-locale.js'
type Native = typeof import('@deepseek-ai/dsh-client-ui-primitives')
type ReactHost = typeof import('react')
export function createLibrary(
  React: ReactHost,
  { Button, Input, SegmentedTabs, IconChevronDownOutlineRegular, Switch }: Native,
) {
  const treeStorageKey = 'capabilityDesk.libraryExpansion'
  const newTree = (expanded = true): Tree => ({ expanded, exceptions: [], detail: '' })
  function readTreeSettings(): Expansion {
    let stored
    try {
      stored = JSON.parse(localStorage.getItem(treeStorageKey) ?? 'null')
    } catch {}
    const remember = stored?.remember === true,
      startExpanded = stored?.startExpanded === true
    const saved = remember && stored?.tree
    const tree =
      saved && typeof saved.expanded === 'boolean' && Array.isArray(saved.exceptions)
        ? {
            expanded: saved.expanded,
            exceptions: saved.exceptions.filter(
              (id: unknown) => typeof id === 'string' && id.startsWith('folder:'),
            ),
            detail: typeof saved.detail === 'string' ? saved.detail : '',
          }
        : newTree(startExpanded)
    return { remember, startExpanded, tree }
  }
  function useLibraryExpansion() {
    const [state, setState] = React.useState(readTreeSettings)
    const current = React.useRef(state)
    function adopt(next: Expansion) {
      current.current = next
      setState(next)
    }
    function change(patch: Partial<Expansion>) {
      const next = { ...current.current, ...patch }
      adopt(next)
      if (!next.remember && patch.tree) return
      const { remember, startExpanded, tree } = next
      try {
        localStorage.setItem(
          treeStorageKey,
          JSON.stringify({ remember, startExpanded, tree: remember ? tree : undefined }),
        )
      } catch {}
    }
    React.useEffect(() => {
      function sync(event: StorageEvent) {
        if (event.key !== treeStorageKey && event.key !== null) return
        const next = readTreeSettings()
        adopt(next.remember ? next : { ...next, tree: current.current.tree })
      }
      window.addEventListener('storage', sync)
      return () => window.removeEventListener('storage', sync)
    }, [])
    return {
      ...state,
      change,
      changeTree: (modify: (tree: Tree) => Tree) => change({ tree: modify(current.current.tree) }),
    }
  }
  function makeTab(value: string, label: string, id: string, panelId: string) {
    return { value, label, id: id + '-' + value, panelId }
  }
  function Library({
    view,
    workspace,
    tab,
    setTab,
    search,
    setSearch,
    entries,
    mode,
    setMode,
    renderItem,
    action,
    busy,
    panelId,
    tabId,
    error,
    expansion,
  }: LibraryProps) {
    const [searchTree, setSearchTree] = React.useState(() => newTree())
    const [menu, setMenu] = React.useState<{ id: string; x: number; y: number } | null>(null),
      [edit, setEdit] = React.useState<Editor | null>(null),
      [drop, setDrop] = React.useState<Drop | null>(null)
    const menuRef = React.useRef<HTMLDivElement>(null),
      dialogRef = React.useRef<HTMLDialogElement>(null),
      dragging = React.useRef(''),
      hover = React.useRef<{ timer?: ReturnType<typeof setTimeout>; id?: string }>({}),
      opener = React.useRef<HTMLElement | null>(null)
    const folders = new Map<string, LibraryNode>(),
      groups = new Map<string, string[]>(),
      parents = new Map<string, string>()
    function add(parent: string, id: string) {
      if (!groups.has(parent)) groups.set(parent, [])
      groups.get(parent)!.push(id)
      parents.set(id, parent)
    }
    for (const node of view.library ?? []) {
      if (node.id.startsWith('folder:')) folders.set(node.id, node)
      add(node.parent, node.id)
    }
    const leaves = new Map(entries.map((entry) => [entry.id, entry]))
    for (const id of leaves.keys()) if (!parents.has(id)) add('', id)
    function path(id: string) {
      const chain = []
      for (let p = parents.get(id); p; p = parents.get(p)) chain.unshift(p)
      return chain
    }
    const crumbs = (ids: string[]) => ids.map((id) => folders.get(id)?.name).join(' › ') || tr('顶层')
    const query = search.trim().toLowerCase()
    React.useEffect(() => {
      setSearchTree(newTree())
    }, [query])
    const tree = query ? searchTree : expansion.tree
    const changeTree = query ? setSearchTree : expansion.changeTree
    const exceptions = new Set(tree.exceptions)
    const folderOpen = (id: string) => tree.expanded !== exceptions.has(id)
    function showFolder(id: string, open: boolean) {
      if (!id || folderOpen(id) === open) return
      changeTree((previous) => {
        const next = new Set(previous.exceptions)
        if (open === previous.expanded) next.delete(id)
        else next.add(id)
        return { ...previous, exceptions: [...next] }
      })
    }
    const visible = new Set<string>(),
      flat: Entry[] = []
    function visit(id: string, ancestorsMatch: boolean) {
      const folder = folders.get(id)
      if (!folder) {
        const row = leaves.get(id)
        if (!row || (tab !== 'all' && row.kind !== tab) || (!ancestorsMatch && !row.match)) return
        visible.add(id)
        flat.push(row)
        return
      }
      const match =
        ancestorsMatch ||
        (!!query && [folder.name, folder.description].some((s) => s?.toLowerCase().includes(query)))
      for (const child of groups.get(id) ?? []) visit(child, match)
      if ((groups.get(id) ?? []).some((key) => visible.has(key)) || (tab === 'all' && (!query || match)))
        visible.add(id)
    }
    for (const id of groups.get('') ?? []) visit(id, false)
    const control = (
      label: React.ReactNode,
      onClick: React.MouseEventHandler<HTMLButtonElement>,
      props: React.ComponentProps<typeof Button> & { key?: string } = {},
    ) => (
      <Button type={'button'} variant={'ghost'} disabled={busy} onClick={onClick} {...props}>
        {label}
      </Button>
    )
    const folderOn = (id: string) => view.folderRules?.[id] ?? view.globalFolderRules?.[id] ?? true
    const cancelHover = () => {
      clearTimeout(hover.current.timer)
      hover.current = {}
    }
    React.useEffect(() => cancelHover, [])
    React.useEffect(() => {
      setEdit(null)
      setMenu(null)
      setDrop(null)
      cancelHover()
    }, [workspace])
    React.useLayoutEffect(() => {
      if (!menu) return
      const el = menuRef.current!
      el.showPopover()
      const box = el.getBoundingClientRect()
      el.style.left = Math.max(4, Math.min(menu.x, window.innerWidth - box.width - 4)) + 'px'
      el.style.top = Math.max(4, Math.min(menu.y, window.innerHeight - box.height - 4)) + 'px'
      el.querySelector('button')?.focus({ preventScroll: true })
      const dismiss = () => setMenu(null)
      const away = (e: PointerEvent) => {
        if (e.target instanceof Node && !el.contains(e.target)) dismiss()
      }
      document.addEventListener('pointerdown', away, true)
      window.addEventListener('resize', dismiss)
      return () => {
        document.removeEventListener('pointerdown', away, true)
        window.removeEventListener('resize', dismiss)
      }
    }, [menu])
    const editing = !!edit
    React.useLayoutEffect(() => {
      if (editing) dialogRef.current?.showModal()
    }, [editing])
    function openMenu(e: React.MouseEvent<HTMLElement>, id = '') {
      e.preventDefault()
      e.stopPropagation()
      opener.current = e.currentTarget
      const box = e.currentTarget.getBoundingClientRect()
      setMenu({
        id,
        x: e.type === 'contextmenu' ? e.clientX : box.left,
        y: e.type === 'contextmenu' ? e.clientY : box.bottom,
      })
    }
    function editor(operation: Editor['operation'], id = '') {
      const folder = folders.get(id),
        parent = operation === 'create' ? (folder ? id : parents.get(id) || '') : parents.get(id) || ''
      setMenu(null)
      setEdit({
        operation,
        id,
        parent,
        name: operation === 'edit' ? (folder?.name ?? '') : '',
        description: operation === 'edit' ? (folder?.description ?? '') : '',
      })
    }
    async function submit(e: React.FormEvent<HTMLFormElement>) {
      if (!edit) return
      e.preventDefault()
      if (await action({ action: 'library', ...edit })) {
        if (edit.operation === 'create') {
          setMode('tree')
          setTab('all')
          setSearch('')
        }
        showFolder(edit.parent, true)
        setEdit(null)
      }
    }
    function dropAt(e: React.DragEvent<HTMLElement>, id: string): Drop {
      const rect = e.currentTarget.getBoundingClientRect(),
        portion = (e.clientY - rect.top) / Math.max(1, rect.height)
      if (!id || (folders.has(id) && portion > 0.22 && portion < 0.78))
        return { parent: id, place: 'inside', target: id }
      return {
        parent: parents.get(id) || '',
        anchor: id,
        after: portion >= 0.5,
        place: portion >= 0.5 ? 'after' : 'before',
        target: id,
      }
    }
    function valid(id: string, d: Drop) {
      return id && id !== d.target && ![d.parent, ...path(d.parent)].includes(id)
    }
    function dragProps(id: string): React.HTMLAttributes<HTMLDivElement> & { 'data-drop'?: string } {
      return {
        draggable: !!id && !busy,
        'data-drop': drop?.target === id ? drop.place : undefined,
        onDragStart: (e) => {
          if (!id) return
          e.stopPropagation()
          dragging.current = id
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('text/plain', id)
        },
        onDragOver: (e) => {
          if (!dragging.current) return
          e.stopPropagation()
          const d = dropAt(e, id)
          if (!valid(dragging.current, d)) {
            setDrop(null)
            cancelHover()
            return
          }
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
          setDrop((old) => (old?.target === id && old.place === d.place ? old : d))
          if (d.place === 'inside' && id && !folderOpen(id)) {
            if (hover.current.id !== id) {
              cancelHover()
              hover.current = { id, timer: setTimeout(() => showFolder(id, true), 550) }
            }
          } else cancelHover()
        },
        onDragLeave: (e) => {
          if (!e.currentTarget.contains(e.relatedTarget instanceof Node ? e.relatedTarget : null)) {
            cancelHover()
            setDrop((old) => (old?.target === id ? null : old))
          }
        },
        onDrop: async (e) => {
          if (!dragging.current) return
          e.preventDefault()
          e.stopPropagation()
          const d = dropAt(e, id),
            source = dragging.current
          dragging.current = ''
          setDrop(null)
          cancelHover()
          if (
            valid(source, d) &&
            (await action({
              action: 'library',
              operation: 'move',
              id: source,
              parent: d.parent,
              anchor: d.anchor,
              after: d.after,
            }))
          ) {
            showFolder(d.parent, true)
          }
        },
        onDragEnd: () => {
          dragging.current = ''
          cancelHover()
          setDrop(null)
        },
      }
    }
    function more(id: string) {
      return control('⋯', (e) => openMenu(e, id), {
        className: 'wc-more',
        'aria-label': tr('管理 {p0}', { p0: folders.get(id)?.name ?? leaves.get(id)?.item.name }),
        'aria-haspopup': 'menu',
      })
    }
    function branch(id: string): React.ReactNode {
      if (!visible.has(id)) return null
      const folder = folders.get(id),
        leaf = leaves.get(id)!
      const expanded = folder ? folderOpen(id) : tree.detail === id
      function reveal() {
        if (folder) showFolder(id, !expanded)
        else changeTree((previous) => ({ ...previous, detail: previous.detail === id ? '' : id }))
      }
      return (
        <div key={id} className={'wc-branch'}>
          {
            <div
              className={'wc-library-row'}
              data-node={id}
              {...dragProps(id)}
              onContextMenu={(e) => openMenu(e, id)}
            >
              {
                <button type={'button'} className={'wc-lead'} aria-expanded={expanded} onClick={reveal}>
                  {
                    <span className={'wc-chevron'} data-open={expanded}>
                      {<IconChevronDownOutlineRegular size={12} />}
                    </span>
                  }
                  {libraryIcon(folder ? 'folder' : leaf.kind)}
                  {
                    <span className={'wc-lead-text'}>
                      {<span>{folder?.name ?? leaf.item.name}</span>}
                      {folder ? (
                        folder.description && <small>{folder.description}</small>
                      ) : (
                        <small className={'wc-source-hint'} title={leaf.sourceHint}>
                          {leaf.sourceHint}
                        </small>
                      )}
                    </span>
                  }
                </button>
              }
              {folder && (
                <Switch
                  label={tr('启用文件夹 {p0}', { p0: folder.name })}
                  checked={folderOn(id)}
                  disabled={busy}
                  onChange={(value) => action({ action: 'library', operation: 'gate', id, value })}
                />
              )}
              {more(id)}
            </div>
          }
          {expanded &&
            (folder ? (
              <div className={'wc-children'}>{(groups.get(id) ?? []).map(branch)}</div>
            ) : (
              renderItem(leaf, false)
            ))}
        </div>
      )
    }
    const name = (id: string) => folders.get(id)?.name ?? leaves.get(id)?.item.name ?? ''
    const editTitles = {
      create: tr('新建文件夹'),
      edit: tr('编辑文件夹'),
      move: tr('移动到…'),
      dissolve: tr('解散文件夹'),
    }
    const menuButton = (title: string, fn: () => void) => control(title, fn, { role: 'menuitem' })
    const folderMenu = folders.has(menu?.id ?? '')
    return (
      <React.Fragment>
        {
          <div className={'wc-library-bar'}>
            {
              <SegmentedTabs
                label={tr('能力类型')}
                value={tab}
                size={'sm'}
                onChange={setTab}
                items={[
                  makeTab('all', tr('全部') + ' (' + entries.length + ')', tabId, panelId),
                  makeTab('skills', 'Skills (' + view.skills.length + ')', tabId, panelId),
                  makeTab('mcp', 'MCP (' + view.mcp.length + ')', tabId, panelId),
                ]}
              />
            }
            {
              <div role={'group'} aria-label={tr('显示方式')} className={'wc-modes'}>
                {['tree', 'flat'].map((value) =>
                  control(value === 'tree' ? tr('文件夹') : tr('平铺卡片'), () => setMode(value), {
                    key: value,
                    'aria-pressed': mode === value,
                  }),
                )}
              </div>
            }
          </div>
        }
        {
          <div className={'wc-row'}>
            {
              <Input
                className={'wc-input wc-grow'}
                type={'search'}
                aria-label={tr('搜索能力')}
                placeholder={tr('搜索名称、说明或来源路径')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            }
            {control(tr('新建文件夹'), () => editor('create'), { variant: 'outline' })}
          </div>
        }
        {
          <div
            id={panelId}
            role={'tabpanel'}
            aria-labelledby={tabId + '-' + tab}
            className={'wc-library-list'}
            onContextMenu={(e) => openMenu(e)}
            {...dragProps('')}
          >
            {mode === 'tree'
              ? (groups.get('') ?? []).map(branch)
              : flat.map((row) => (
                  <div
                    key={row.id}
                    className={'wc-flat'}
                    data-node={row.id}
                    {...dragProps(row.id)}
                    onContextMenu={(e) => openMenu(e, row.id)}
                  >
                    {
                      <div className={'wc-flat-head'}>
                        {<span>{(row.kind === 'mcp' ? 'MCP' : 'Skill') + ' · ' + crumbs(path(row.id))}</span>}
                        {more(row.id)}
                      </div>
                    }
                    {renderItem(row)}
                  </div>
                ))}
            {!(mode === 'tree' ? visible.size : flat.length) && (
              <p className={'wc-muted'}>{tr('没有匹配的能力。')}</p>
            )}
          </div>
        }
        {menu && (
          <div
            ref={menuRef}
            popover={'manual'}
            role={'menu'}
            className={'wc-folder-menu'}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setMenu(null)
                opener.current?.focus?.()
              }
              if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault()
                const buttons = [...menuRef.current!.querySelectorAll('button')]
                buttons[
                  (buttons.findIndex((button) => button === document.activeElement) +
                    (e.key === 'ArrowDown' ? 1 : -1) +
                    buttons.length) %
                    buttons.length
                ]?.focus()
              }
            }}
            onBlur={(e) => {
              if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(null)
            }}
          >
            {menuButton(folderMenu ? tr('新建子文件夹') : tr('新建文件夹'), () => editor('create', menu.id))}
            {folderMenu && menuButton(editTitles.edit, () => editor('edit', menu.id))}
            {menu.id && menuButton(editTitles.move, () => editor('move', menu.id))}
            {folderMenu &&
              menuButton(workspace ? tr('继承全局开关') : tr('使用默认'), () => {
                setMenu(null)
                action({ action: 'library', operation: 'gate', id: menu.id, value: null })
              })}
            {folderMenu && menuButton(editTitles.dissolve, () => editor('dissolve', menu.id))}
          </div>
        )}
        {edit && (
          <dialog
            ref={dialogRef}
            className={'wc-folder-dialog'}
            aria-label={editTitles[edit.operation]}
            onCancel={() => setEdit(null)}
          >
            {
              <form onSubmit={submit}>
                {<strong>{editTitles[edit.operation]}</strong>}
                {
                  <span className={'wc-muted'}>
                    {edit.operation === 'create'
                      ? crumbs(edit.parent ? [...path(edit.parent), edit.parent] : [])
                      : name(edit.id)}
                  </span>
                }
                {['edit', 'create'].includes(edit.operation) && (
                  <React.Fragment>
                    {
                      <label>
                        {tr('名称')}
                        {
                          <Input
                            autoFocus={true}
                            required={true}
                            maxLength={128}
                            value={edit.name}
                            onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                          />
                        }
                      </label>
                    }
                    {
                      <label>
                        {tr('描述（选填）')}
                        {
                          <textarea
                            rows={2}
                            maxLength={1024}
                            value={edit.description}
                            onChange={(e) => setEdit({ ...edit, description: e.target.value })}
                          />
                        }
                      </label>
                    }
                  </React.Fragment>
                )}
                {edit.operation === 'move' && (
                  <label>
                    {tr('目标文件夹')}
                    {
                      <select
                        value={edit.parent}
                        onChange={(e) => setEdit({ ...edit, parent: e.target.value })}
                      >
                        {<option value={''}>{tr('顶层')}</option>}
                        {[...folders]
                          .filter(([id]) => id !== edit.id && !path(id).includes(edit.id))
                          .map(([id]) => (
                            <option key={id} value={id}>
                              {crumbs([...path(id), id])}
                            </option>
                          ))}
                      </select>
                    }
                  </label>
                )}
                {edit.operation === 'dissolve' && <p>{tr('其中的条目和子文件夹会移至上一级。')}</p>}
                {error && (
                  <p className={'wc-error'} role={'alert'}>
                    {messageText(error)}
                  </p>
                )}
                {
                  <div className={'wc-dialog-actions'}>
                    {control(tr('取消'), () => setEdit(null))}
                    {
                      <Button
                        type={'submit'}
                        variant={'primary'}
                        disabled={busy || (['create', 'edit'].includes(edit.operation) && !edit.name.trim())}
                      >
                        {edit.operation === 'create'
                          ? tr('创建')
                          : edit.operation === 'dissolve'
                            ? tr('解散')
                            : tr('保存')}
                      </Button>
                    }
                  </div>
                }
              </form>
            }
          </dialog>
        )}
      </React.Fragment>
    )
  }
  function libraryIcon(kind: Kind | 'folder') {
    const paths = {
      folder: 'M2 7V5a1 1 0 0 1 1-1h6l2 3h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z',
      skills: 'M12 5v15M12 5Q8 2 2 4v14q6-2 10 2 4-4 10-2V4q-6-2-10 1',
      mcp: 'M8 2v5m8-5v5M5 7h14v4a7 7 0 0 1-14 0zM12 18v4',
    }
    return (
      <svg
        width={16}
        height={16}
        viewBox={'0 0 24 24'}
        fill={'none'}
        stroke={'currentColor'}
        strokeWidth={1.6}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
        aria-hidden={true}
      >
        {<path d={paths[kind]} />}
      </svg>
    )
  }
  return { makeTab, useLibraryExpansion, Library }
}
