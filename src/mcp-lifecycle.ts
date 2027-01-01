import type { Context } from '@deepseek-ai/cordis'
import * as nativeMcp from '@deepseek-ai/dsh-mcp-client'
import type { McpManagedServerStatus } from '@deepseek-ai/dsh-mcp-manager'
import type { McpRow } from './types.js'

export type HostStatus = McpManagedServerStatus['state']
interface Client {
  fingerprint: string
  instance?: nativeMcp.McpServerInstance
  status?: nativeMcp.McpConnectionStatusHandle
  failed: boolean
}
function nativeInput(row: McpRow): nativeMcp.ConfigInput {
  const config = row.config
  if (config?.transport === 'stdio' && config.command)
    return { ...config, transport: 'stdio', command: config.command }
  if (config?.transport === 'streamable-http' && config.url)
    return { ...config, transport: 'streamable-http', url: config.url }
  throw new Error('MCP 服务配置无效。')
}

// Public status only. Native lastError and authorization data may be sensitive.
export function connectionLabel(state: HostStatus | undefined, hasTools: boolean, native: boolean) {
  switch (state) {
    case 'disabled':
      return 'native-disabled'
    case 'closed':
      return 'disconnected'
    case 'failed':
      return 'error'
    case 'reconnecting':
    case 'waiting-authorization':
    case 'waiting-credentials':
    case 'connecting':
      return state
    case 'connected':
      return !hasTools ? 'connected-no-tools' : native ? 'native' : 'connected'
    default:
      return native ? (hasTools ? 'native' : 'configured') : 'disconnected'
  }
}

export function createMcpLifecycle(ctx: Context) {
  // The manager also owns an mcpClientHost. Keep its registrations independent
  // and allow this plugin to unload all of its own clients without touching it.
  const host = new nativeMcp.McpClientHost(ctx.isolate('mcpClientHost'))
  const active = new Map<string, Client>()
  const failedCleanup = new Set<string>()
  async function remove(id: string) {
    const entry = active.get(id)
    if (!entry) return
    active.delete(id)
    try {
      const result = await entry.instance?.dispose()
      if (result && (!result.closeConfirmed || result.cleanupError !== undefined)) failedCleanup.add(id)
    } catch {
      failedCleanup.add(id)
    }
  }
  function mount(row: McpRow) {
    const { id, fingerprint } = row
    if (active.has(id) || failedCleanup.has(id)) return
    const client: Client = { fingerprint, failed: false }
    active.set(id, client)
    try {
      const input = nativeInput(row)
      const config = host.validate(input, ['workspace-capabilities', row.namespace])
      const instance = host.mount(config)
      client.instance = instance
      // No model or browser interaction waits on a slow server.
      void instance.ready.then(
        (handle) => {
          client.status = handle
        },
        () => {
          client.failed = true
        },
      )
    } catch {
      client.failed = true
    }
  }
  return {
    remove,
    mount,
    has: (id: string) => active.has(id) || failedCleanup.has(id),
    entries: () => Array.from(active, ([id, client]) => [id, client.fingerprint] as const),
    current(row: McpRow): HostStatus | undefined {
      if (failedCleanup.has(row.id)) return 'failed'
      const client = active.get(row.id)
      if (!client || client.fingerprint !== row.fingerprint) return
      return client.failed ? 'failed' : (client.status?.current().state ?? 'connecting')
    },
    async close() {
      await Promise.all([...active.keys()].map(remove))
    },
  }
}
