import { join } from 'node:path';
import { FileSystemSkillProvider } from '@deepseek-ai/dsh-skill-filesystem';
import { canonical } from './policy.js';

export function isDshSkillSource(source) {
  return source === 'project-dsh' || source === 'user-dsh';
}

export class DshSkillProvider extends FileSystemSkillProvider {
  async roots(cwd) {
    return (await super.roots(cwd)).filter(root => isDshSkillSource(root.source));
  }
}

// Reuse DSH's parser, precedence and bounded watchers for imported skills.
export class CapabilitySkillProvider extends FileSystemSkillProvider {
  async roots(cwd) {
    const roots = (await super.roots(cwd)).filter(root => !isDshSkillSource(root.source) && root.source !== 'bundled');
    if (cwd) {
      const projectRoot = canonical(cwd);
      roots.push({ path: join(projectRoot, '.claude/skills'), source: 'project-claude', rank: 210, projectRoot },
        { path: join(projectRoot, '.codex/skills'), source: 'project-codex', rank: 220, projectRoot });
    }
    return roots;
  }
}
