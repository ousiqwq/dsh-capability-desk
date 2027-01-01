import type { Workspace } from './types.js'
import { tr } from './client-locale.js'
type Native = typeof import('@deepseek-ai/dsh-client-ui-primitives')
type ReactHost = typeof import('react')
export function createControls(
  React: ReactHost,
  { Button, IconChevronDownOutlineRegular, Menu, Switch }: Native,
) {
  // Keep native menu rendering/keyboard behavior; pin its portal to this exact button.
  // Numeric viewport coordinates also work when browser CSS anchors are unavailable.
  let floatingMenuSequence = 0
  function AnchoredMenu(props: React.ComponentProps<typeof Menu>) {
    const identity = React.useRef<string | null>(null),
      close = React.useRef(props.onClose)
    close.current = props.onClose
    if (identity.current === null) identity.current = 'wc-floating-menu-' + ++floatingMenuSequence
    const className = identity.current
    React.useLayoutEffect(() => {
      if (!props.open) return
      const list = document.querySelector<HTMLElement>('.' + className),
        anchor = props.anchorRef?.current
      if (!list || !anchor) return
      let frame: number,
        previousBox = ''
      const position = () => {
        if (!anchor.isConnected || !anchor.getClientRects().length) {
          close.current()
          return
        }
        const box = anchor.getBoundingClientRect(),
          margin = 12,
          gap = 4,
          width = window.innerWidth,
          height = window.innerHeight
        previousBox = [box.x, box.y, box.width, box.height].join(',')
        Object.assign(list.style, {
          positionAnchor: 'auto',
          positionTryFallbacks: 'none',
          top: '12px',
          left: '12px',
          right: 'auto',
          bottom: 'auto',
          margin: '0',
        })
        if (props.minWidthFromAnchor) list.style.minWidth = Math.min(box.width, width - 2 * margin) + 'px'
        const viewport = list.querySelector(':scope > [role="presentation"]'),
          natural =
            list.offsetHeight + Math.max(0, (viewport?.scrollHeight ?? 0) - (viewport?.clientHeight ?? 0))
        const below = Math.max(0, height - margin - box.bottom - gap),
          above = Math.max(0, box.top - gap - margin),
          useBelow = natural <= below || below >= above
        const room = useBelow ? below : above
        list.style.maxHeight = room + 'px'
        const bounds = list.getBoundingClientRect(),
          x = props.align === 'end' ? box.right - bounds.width : box.left
        list.style.left = Math.max(margin, Math.min(x, width - margin - bounds.width)) + 'px'
        list.style.top = Math.max(margin, useBelow ? box.bottom + gap : box.top - gap - bounds.height) + 'px'
        list.dataset.menuOwner = anchor.getAttribute('aria-label') ?? ''
      }
      const scrolled = (event: Event) => {
        if (event.target instanceof Element && event.target.closest('[role="menu"]')) return
        const box = anchor.getBoundingClientRect()
        if ([box.x, box.y, box.width, box.height].join(',') !== previousBox) close.current()
      }
      const resized = () => close.current()
      position()
      const observer = new ResizeObserver(position)
      observer.observe(anchor)
      observer.observe(list)
      const track = () => {
        if (!anchor.isConnected) {
          close.current()
          return
        }
        const box = anchor.getBoundingClientRect()
        if ([box.x, box.y, box.width, box.height].join(',') !== previousBox) position()
        frame = requestAnimationFrame(track)
      }
      frame = requestAnimationFrame(track)
      document.addEventListener('scroll', scrolled, true)
      window.addEventListener('resize', resized)
      window.visualViewport?.addEventListener('resize', resized)
      return () => {
        cancelAnimationFrame(frame)
        observer.disconnect()
        document.removeEventListener('scroll', scrolled, true)
        window.removeEventListener('resize', resized)
        window.visualViewport?.removeEventListener('resize', resized)
      }
    }, [props.open, props.anchorRef, props.minWidthFromAnchor, props.align, className])
    return (
      <Menu
        {...props}
        anchorRef={undefined}
        listClassName={[props.listClassName, className].filter(Boolean).join(' ')}
      />
    )
  }
  function Toggle({
    label,
    checked,
    disabled,
    onChange,
  }: {
    label: string
    checked: boolean
    disabled?: boolean
    onChange: (value: boolean) => void
  }) {
    return (
      <div className={'wc-toggle'}>
        {<Switch label={label} checked={checked} disabled={disabled} onChange={onChange} />}
        {<span>{label}</span>}
      </div>
    )
  }
  function RuleSelect({
    label,
    value,
    options,
    disabled,
    onChange,
  }: {
    label: string
    value: string
    options: { id: string; label: string }[]
    disabled: boolean
    onChange: (id: string) => void
  }) {
    const [open, setOpen] = React.useState(false),
      anchorRef = React.useRef<HTMLButtonElement>(null)
    React.useEffect(() => {
      if (disabled) setOpen(false)
    }, [disabled])
    return (
      <AnchoredMenu
        anchorRef={anchorRef}
        open={open && !disabled}
        items={options}
        selectedId={value}
        portal={true}
        minWidthFromAnchor={true}
        className={'wc-rule'}
        onClose={() => setOpen(false)}
        onSelect={(id) => {
          setOpen(false)
          onChange(id)
        }}
        anchor={
          <Button
            ref={anchorRef}
            variant={'outline'}
            className={'wc-rule-trigger'}
            disabled={disabled}
            aria-label={label}
            aria-haspopup={'menu'}
            aria-expanded={open && !disabled}
            onClick={() => setOpen((current) => !current)}
          >
            {<span className={'wc-rule-label'}>{options.find((item) => item.id === value)?.label}</span>}
            {<IconChevronDownOutlineRegular size={14} aria-hidden={true} />}
          </Button>
        }
      />
    )
  }
  function ScopeSelect({
    value,
    workspaces,
    disabled,
    onChange,
  }: {
    value: string
    workspaces: Workspace[]
    disabled: boolean
    onChange: (path: string) => void
  }) {
    const [open, setOpen] = React.useState(false),
      anchorRef = React.useRef<HTMLButtonElement>(null)
    React.useEffect(() => {
      if (disabled) setOpen(false)
    }, [disabled])
    const current = workspaces.find((item) => item.path === value)
    const items = [
      { id: 'global', label: tr('全局默认') },
      ...workspaces.map((item) => ({
        id: 'workspace:' + item.path,
        label: (
          <span className={'wc-scope-option'}>
            {<span>{item.title}</span>}
            {<small className={'wc-scope-path'}>{item.path}</small>}
          </span>
        ),
      })),
    ]
    return (
      <AnchoredMenu
        anchorRef={anchorRef}
        open={open && !disabled}
        items={items}
        selectedId={value ? 'workspace:' + value : 'global'}
        portal={true}
        minWidthFromAnchor={true}
        className={'wc-scope-menu'}
        onClose={() => setOpen(false)}
        onSelect={(id) => {
          setOpen(false)
          onChange(id === 'global' ? '' : id.slice(10))
        }}
        anchor={
          <Button
            ref={anchorRef}
            variant={'outline'}
            className={'wc-native-control wc-scope-trigger'}
            aria-label={tr('规则范围')}
            aria-haspopup={'menu'}
            aria-expanded={open && !disabled}
            disabled={disabled}
            onClick={() => setOpen((current) => !current)}
          >
            {
              <span className={'wc-scope-name'}>
                {value ? (current?.title ?? value.split('/').filter(Boolean).at(-1)) : tr('全局默认')}
              </span>
            }
            {<IconChevronDownOutlineRegular size={14} aria-hidden={true} />}
          </Button>
        }
      />
    )
  }
  return { Toggle, RuleSelect, ScopeSelect }
}
