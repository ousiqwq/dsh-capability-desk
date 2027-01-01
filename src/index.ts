import type { Context, Fiber } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-workspace'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-settings'
import type { Config as SkillConfig } from '@deepseek-ai/dsh-skill-filesystem'
interface PluginConfig {
  dataDir?: string
  skillRoots: string[]
  translationTargetLanguage?: string | (() => string) | { get: () => string }
}
interface Source {
  option: 'includeDshSkills' | 'includeExternal'
  name: string
  Provider: typeof DshSkillProvider | typeof CapabilitySkillProvider
  config: SkillConfig
  fiber?: Fiber
}
import z from '@deepseek-ai/schemastery'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { CapabilitySkillProvider, DshSkillProvider } from './skill-provider.js'
import { PolicyStore } from './store.js'
import { collectWorkspaces } from './workspaces.js'
import { Discovery } from './discovery.js'
import { createRuntime } from './runtime.js'
import { createApi, BASE } from './http-api.js'
import { TranslationService } from './translations.js'

export const name = 'workspace-capabilities'
export const inject = ['skills', 'tools', 'agents', 'workspaceRegistry']
export const Config = z.object({
  dataDir: z.string(),
  skillRoots: z.array(String).default([]),
  translationTargetLanguage: z
    .string()
    .max(160)
    .pattern(/^[^\u0000-\u001f\u007f]*$/u)
    .default('')
    .volatile(),
})

export async function apply(ctx: Context, config: PluginConfig) {
  const home = homedir(),
    dshHome = process.env.DSH_HOME || join(home, '.dsh')
  const baseline = await ctx.skills.snapshot({ cwd: process.cwd() })
  const store = await new PolicyStore(
    join(config.dataDir || join(dshHome, 'workspace-capabilities'), 'policy.json'),
  ).init(baseline.skills.map((item) => item.name))
  const workspaces = async () =>
    collectWorkspaces({
      cwd: process.cwd(),
      registered: ctx.workspaceRegistry.list(),
      mainDirectory: (id) => ctx.workspaceRegistry.environments.mainDirectory(id),
      agents: ctx.agents.list(),
      rules: store.state.workspaces,
    })
  let runtime: ReturnType<typeof createRuntime>
  const skillSources: Source[] = [
    {
      option: 'includeDshSkills',
      name: 'capabilities-dsh-skills',
      Provider: DshSkillProvider,
      config: { providerName: 'workspace-capabilities-dsh-filesystem', dshHome },
    },
    {
      option: 'includeExternal',
      name: 'capabilities-external-skills',
      Provider: CapabilitySkillProvider,
      config: {
        providerName: 'workspace-capabilities-filesystem',
        dshHome,
        customSkillDirs: [
          join(home, '.cc-switch/skills'),
          join(home, '.codex/skills'),
          join(home, '.codex/skills/.system'),
          join(home, '.claude/skills'),
          ...config.skillRoots,
        ],
      },
    },
  ]
  let sourceQueue = Promise.resolve()
  function syncSources() {
    sourceQueue = sourceQueue.then(performSourceSync, performSourceSync)
    return sourceQueue
  }
  async function performSourceSync() {
    for (const source of skillSources) {
      const enabled = store.state.discovery[source.option]
      if (enabled && !source.fiber) {
        const fiber = ctx.use({
          name: source.name,
          inject: ['skills'],
          apply(child) {
            let provider: DshSkillProvider | CapabilitySkillProvider
            child.skills.registerProvider(
              (control) => (provider = new source.Provider(child, control, source.config)),
            )
            child.effect(() => () => provider.dispose(), 'capabilities: skill watchers')
          },
        })
        await fiber.await()
        source.fiber = fiber
      } else if (!enabled && source.fiber) {
        await source.fiber.dispose()
        source.fiber = undefined
      }
    }
    // Drain an old scan first so disabling external sources cannot publish a stale mixed catalog.
    if (discovery.scanPromise) await discovery.scanPromise
    await discovery.scan()
    await runtime.changed()
  }
  const discovery = new Discovery({
    home,
    dshHome,
    workspaces,
    schemas: () => runtime?.originalSchemas() ?? [],
    managed: () => ctx.get('mcpManager')?.list() ?? [],
    snapshot: (options) => runtime.originalSnapshot(options),
    includeExternal: () => store.state.discovery.includeExternal,
  })
  runtime = createRuntime(ctx, store, discovery)
  await syncSources()
  const translations = await new TranslationService(
    ctx,
    join(config.dataDir || join(dshHome, 'workspace-capabilities'), 'translations.json'),
    {
      targetLanguage: () => {
        const value = config.translationTargetLanguage
        return value && typeof value === 'object'
          ? value.get()
          : typeof value === 'function'
            ? value()
            : (value ?? '')
      },
    },
  ).init()
  ctx.effect(() => () => translations.close(), 'capabilities: translation lifecycle')
  ctx.inject(['settings'], (child) => child.settings.configure({ auto: false }, ctx.fiber))
  ctx.inject(['webServer'], (child) => {
    const api = createApi(child, store, discovery, runtime, { syncSources, translations })
    child.effect(
      () => child.webServer.register({ kind: 'prefix', path: BASE, auth: 'required', handler: api.handler }),
      'capabilities: authenticated settings API',
    )
  })
  let scanning = false
  const timer = setInterval(async () => {
    if (scanning) return
    scanning = true
    try {
      await discovery.scan()
      await runtime.sync()
    } catch {
      /* Keep last known catalog, never execute a failed discovery. */
    } finally {
      scanning = false
    }
  }, 15000)
  timer.unref()
  ctx.effect(() => () => clearInterval(timer), 'capabilities: discovery refresh')
}
