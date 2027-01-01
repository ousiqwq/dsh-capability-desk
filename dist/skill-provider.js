import { join, sep } from 'node:path';
import { FileSystemSkillProvider } from '@deepseek-ai/dsh-skill-filesystem';
import { canonical } from './policy.js';
import { narrowRoots } from './host-041.js';
export const isDshSkillSource = (source) => source === 'user-dsh' || source === 'project-dsh';
class Source {
    name;
    provider;
    constructor(ctx, control, config = {}) {
        const provider = (this.provider = new FileSystemSkillProvider(ctx, control, config));
        this.name = provider.name;
        narrowRoots(provider, (roots, cwd) => this.roots(roots, cwd));
    }
    async list(options) {
        // The plugin manages local directories. A remote provider must never
        // resolve its cwd via the local filesystem or inherit a local grant.
        if (options.host !== undefined)
            return [];
        const result = await this.provider.list(options);
        const rows = Array.isArray(result) ? result : result.candidates;
        const candidates = rows
            .filter((row) => this.accepts(row.source))
            .map((row) => this.project(row, options.cwd));
        return Array.isArray(result) ? candidates : { ...result, candidates };
    }
    project(row, _cwd) {
        return row;
    }
    get(row, options) {
        return this.provider.get(row, options);
    }
    observeHostMutation(path) {
        this.provider.observeHostMutation(path);
    }
    dispose() {
        return this.provider.dispose();
    }
}
export class DshSkillProvider extends Source {
    accepts(source) {
        return isDshSkillSource(source);
    }
    roots(roots) {
        return roots.filter((root) => this.accepts(root.source));
    }
}
const extras = [
    ['claude', 210],
    ['codex', 220],
];
export class CapabilitySkillProvider extends Source {
    accepts(source) {
        return !isDshSkillSource(source) && source !== 'bundled';
    }
    roots(all, cwd) {
        const roots = all.filter((root) => this.accepts(root.source));
        const projectRoot = canonical(cwd);
        if (projectRoot)
            for (const [app, rank] of extras)
                roots.push({ path: join(projectRoot, '.' + app, 'skills'), source: 'custom', rank, projectRoot });
        return roots;
    }
    project(row, cwd) {
        if (cwd && row.source === 'custom')
            for (const [app, rank] of extras)
                if (row.path?.startsWith(join(canonical(cwd), '.' + app, 'skills') + sep))
                    return { ...row, source: 'project-' + app, rank };
        return row;
    }
}
