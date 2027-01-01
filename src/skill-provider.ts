import { join, sep } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type {
  SkillProvider,
  SkillLookupOptions,
  SkillCandidate,
  SkillProviderControl,
} from '@deepseek-ai/dsh-skill'
import { FileSystemSkillProvider, type Config } from '@deepseek-ai/dsh-skill-filesystem'
import { canonical } from './policy.js'
import { narrowRoots, type Root } from './host-041.js'

export const isDshSkillSource = (source: string) => source === 'user-dsh' || source === 'project-dsh'
abstract class Source implements SkillProvider {
  readonly name: string
  protected readonly provider: FileSystemSkillProvider
  constructor(ctx: Context, control: SkillProviderControl, config: Config = {}) {
    const provider = (this.provider = new FileSystemSkillProvider(ctx, control, config))
    this.name = provider.name
    narrowRoots(provider, (roots, cwd) => this.roots(roots, cwd))
  }
  protected abstract roots(roots: Root[], cwd?: string): Root[]
  protected abstract accepts(source: string): boolean
  async list(options: SkillLookupOptions) {
    // The plugin manages local directories. A remote provider must never
    // resolve its cwd via the local filesystem or inherit a local grant.
    if (options.host !== undefined) return []
    const result = await this.provider.list(options)
    const rows = Array.isArray(result) ? result : result.candidates
    const candidates = rows
      .filter((row) => this.accepts(row.source))
      .map((row) => this.project(row, options.cwd))
    return Array.isArray(result) ? candidates : { ...result, candidates }
  }
  protected project(row: SkillCandidate, _cwd?: string): SkillCandidate {
    return row
  }
  get(row: SkillCandidate, options: SkillLookupOptions) {
    return this.provider.get(row, options)
  }
  observeHostMutation(path: string) {
    this.provider.observeHostMutation(path)
  }
  dispose() {
    return this.provider.dispose()
  }
}
export class DshSkillProvider extends Source {
  protected accepts(source: string) {
    return isDshSkillSource(source)
  }
  protected roots(roots: Root[]) {
    return roots.filter((root) => this.accepts(root.source))
  }
}
const extras = [
  ['claude', 210],
  ['codex', 220],
] as const
export class CapabilitySkillProvider extends Source {
  protected accepts(source: string) {
    return !isDshSkillSource(source) && source !== 'bundled'
  }
  protected roots(all: Root[], cwd?: string) {
    const roots = all.filter((root) => this.accepts(root.source))
    const projectRoot = canonical(cwd)
    if (projectRoot)
      for (const [app, rank] of extras)
        roots.push({ path: join(projectRoot, '.' + app, 'skills'), source: 'custom', rank, projectRoot })
    return roots
  }
  protected project(row: SkillCandidate, cwd?: string) {
    if (cwd && row.source === 'custom')
      for (const [app, rank] of extras)
        if (row.path?.startsWith(join(canonical(cwd), '.' + app, 'skills') + sep))
          return { ...row, source: 'project-' + app, rank }
    return row
  }
}
