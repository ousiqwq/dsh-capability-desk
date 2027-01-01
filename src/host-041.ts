// The only two private 0.4.1-alpha.1 service shapes used here. The host
// does not expose per-source roots, nor a scoped filter for load_tools.
import type { Context } from '@deepseek-ai/cordis'
import { symbols } from '@deepseek-ai/cordis'
import type { FileSystemSkillProvider } from '@deepseek-ai/dsh-skill-filesystem'
import { record } from './types.js'
type ToolSource = Pick<Context['tools'], 'get' | 'getAll'>
function isSource(source: unknown): source is ToolSource {
  return record(source) && typeof source.get === 'function' && typeof source.getAll === 'function'
}
export function toolSource(ctx: Context) {
  const raw = Reflect.get(ctx.tools, symbols.original)
  const source: unknown = Reflect.get(raw, 'registrations')
  if (!isSource(source)) throw new Error('当前宿主缺少工具来源接口。')
  return source
}
export interface Root {
  path: string
  source: string
  rank: number
  projectRoot?: string
}
export function narrowRoots(
  provider: FileSystemSkillProvider,
  select: (roots: Root[], cwd?: string) => Root[],
) {
  const original: unknown = Reflect.get(provider, 'roots')
  if (typeof original !== 'function') throw new Error('当前宿主缺少 Skill 来源接口。')
  Object.defineProperty(provider, 'roots', {
    value: async (cwd?: string, signal?: AbortSignal) => {
      const roots: unknown = await original.call(provider, cwd, signal)
      if (
        !Array.isArray(roots) ||
        roots.some(
          (root) =>
            !record(root) ||
            typeof root.path !== 'string' ||
            typeof root.source !== 'string' ||
            typeof root.rank !== 'number',
        )
      )
        throw new Error('当前宿主 Skill 来源格式已改变。')
      return select(roots, cwd)
    },
  })
}
