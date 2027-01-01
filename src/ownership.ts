import type { Fields, Workspace } from './types.js'

/** Directory grants in v1 are shared. Only an affirmative choice for the
 * current owners can widen access to a directory shared by multiple workspaces. */
export function sharedOwners(workspaces: Workspace[], path: string, action: Fields) {
  if (!path || action.value === false) return []
  if (
    action.action !== 'rule' &&
    action.action !== 'approve' &&
    !(action.action === 'library' && action.operation === 'gate')
  )
    return []
  const owners = workspaces.find((w) => w.path === path)?.registrations ?? []
  return owners.length > 1 ? owners.map((row) => row.workspaceId).sort() : []
}
