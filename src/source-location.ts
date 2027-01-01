import type { Workspace, Kind, Origin as SkillOrigin } from './types.js'
type Origin = Partial<SkillOrigin>
export interface Roots {
  home: string
  dshHome: string
  workspaces: Workspace[]
}
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'

function pathWithin(root: string, path: string) {
  if (!root || !isAbsolute(path)) return undefined
  const child = relative(root, path)
  if (child === '..' || child.startsWith('..' + sep) || isAbsolute(child)) return undefined
  return child.split(sep).join('/')
}

const applications = [
  ['.cc-switch', 'CC Switch'],
  ['.codex', 'Codex'],
  ['.claude', 'Claude'],
  ['.config/Claude', 'Claude'],
  ['.cursor', 'Cursor'],
  ['.agents', 'Agents'],
]

function displayPath(path: string, workspace: string, home: string) {
  const local = pathWithin(workspace, path)
  if (local !== undefined) return local || '.'
  const user = pathWithin(home, path)
  if (user !== undefined) return user ? '~/' + user : '~'
  return path.split(sep).join('/')
}

function compactPath(path: string) {
  const parts = path.split('/').filter(Boolean)
  const prefix = parts[0] === '~' ? '~/' : ''
  if (parts.length <= (prefix ? 4 : 3)) return path
  return prefix + '…/' + parts.slice(-2).join('/')
}

export function sourceLocation(
  {
    kind,
    file = '',
    source = '',
    name,
    workspace = '',
    resourceBase,
  }: Origin & { file?: string; kind: Kind; name?: string },
  { home, dshHome, workspaces }: Roots,
) {
  const configPath = kind === 'mcp' ? file.split('#projects:', 1)[0] : file
  // Filesystem providers expose the entry directory separately from the resolved Markdown path.
  const directory = kind === 'skills' && resourceBase?.kind === 'directory' ? resourceBase.path : ''
  const entry = directory && basename(configPath) === 'SKILL.md' ? join(directory, 'SKILL.md') : configPath
  const anchor = directory || entry
  const owner = workspaces.reduce(
    (found, item) =>
      pathWithin(item.path, anchor) !== undefined && item.path.length > found.length ? item.path : found,
    '',
  )
  const scope = workspace || owner
  const projectPath = pathWithin(scope, anchor)
  const homePath = pathWithin(home, anchor)
  const appRoot = projectPath ?? homePath ?? ''
  const matches = (key: string) => appRoot === key || appRoot.startsWith(key + '/')
  const dshSource =
    matches('.dsh') ||
    pathWithin(dshHome, anchor) !== undefined ||
    ['project-dsh', 'user-dsh', 'bundled', 'runtime'].includes(source) ||
    (kind === 'mcp' && !isAbsolute(entry))
  const app = dshSource
    ? 'DSH'
    : applications.find(
        ([prefix]) => matches(prefix) || (prefix === '.claude' && appRoot === '.claude.json'),
      )?.[1]
  let meaningfulPath = entry
  if (directory) meaningfulPath = directory
  else if (kind === 'skills' && isAbsolute(entry)) meaningfulPath = dirname(entry)
  if (kind === 'skills' && basename(meaningfulPath) === name) meaningfulPath = dirname(meaningfulPath)
  const path = anchor && isAbsolute(anchor) ? entry : ''
  return {
    workspace: scope,
    app: app ?? '',
    shortPath: path ? compactPath(displayPath(meaningfulPath, scope, home)) : '',
    path,
    ...(path && configPath !== path && { target: configPath }),
  }
}
