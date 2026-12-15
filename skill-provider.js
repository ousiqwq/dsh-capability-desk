import { join } from 'node:path';
import { FileSystemSkillProvider } from '@deepseek-ai/dsh-skill-filesystem';
import { canonical } from './policy.js';

export function isDshSkillSource(source) {
  return source === 'project-dsh' || source === 'user-dsh';
}

export class DshSkillProvider extends FileSystemSkillProvider {
  async roots(cwd,signal) {
    return (await super.roots(cwd,signal)).filter(root => isDshSkillSource(root.source));
  }
}

// Reuse DSH's parser, precedence and bounded watchers for imported skills.
export class CapabilitySkillProvider extends FileSystemSkillProvider {
  async list(options) {
    const rows=await super.list(options)
    if (!options.cwd || options.host) return rows
    const dir=canonical(options.cwd)
    for(const entry of Array.isArray(rows)?rows:rows.candidates){
      if(entry.source!=='custom')continue
      for(const [app,rank] of [['claude',210],['codex',220]]) {
        if(entry.path.startsWith(join(dir,'.'+app,'skills')+'/')){
          entry.rank=rank
          entry.source='project-'+app
        }
      }
    }
    return rows
  }
  async roots(cwd,signal) {
    const roots = (await super.roots(cwd,signal)).filter(root => !isDshSkillSource(root.source) && root.source !== 'bundled');
    if (cwd) {
      const projectRoot = canonical(cwd);
      roots.push({ path: join(projectRoot, '.claude/skills'), source: 'custom', rank: 210, projectRoot },
        { path: join(projectRoot, '.codex/skills'), source: 'custom', rank: 220, projectRoot });
    }
    return roots;
  }
}
