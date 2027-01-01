import type { EnvironmentId } from '@deepseek-ai/dsh-workspace'
import { agentPath, canonical } from './policy.js'
import type { Workspace, Policy } from './types.js'

interface Registration {
  id?: string
  title: string
  defaultEnvironmentId?: EnvironmentId
  path?: string
}
interface Inventory {
  cwd: string
  registered?: readonly Registration[]
  agents?: readonly object[]
  rules?: Policy['workspaces']
  mainDirectory?: (id: EnvironmentId) => string
}
// A 0.4 workspace owns an environment, not a directory. Policy v1 still has
// directory semantics, so surface aliases together and never scan attachments.
export function collectWorkspaces({
  cwd,
  registered = [],
  agents = [],
  rules = {},
  mainDirectory,
}: Inventory) {
  const entries = new Map<string, Workspace>()
  const add = (input?: string, title?: string) => {
    const path = canonical(input)
    if (!path) return
    const item = entries.get(path) ?? { path, title: path.split('/').at(-1) || path }
    if (title) item.title = title
    entries.set(path, item)
    return item
  }
  add(cwd)
  for (const agent of agents) add(agentPath(agent))
  for (const path of Object.keys(rules)) add(path)
  for (const { id, title, defaultEnvironmentId, path } of registered) {
    const entry = add(defaultEnvironmentId ? mainDirectory?.(defaultEnvironmentId) : path, title)
    if (entry && id && defaultEnvironmentId) {
      const owners = (entry.registrations ??= [])
      owners.push({ workspaceId: id, defaultEnvironmentId, title })
      entry.title = owners.map((owner) => owner.title).join(' / ')
    }
  }
  return [...entries.values()].sort((a, b) => a.path.localeCompare(b.path))
}
