import { record } from './types.js';
export const REMOTE = 'remote:unmapped';
export function agentPath(scope) {
    if (!('session' in scope) || !scope.session)
        return '';
    const { ctx, session } = scope;
    const directory = ctx?.get?.('workingDirectory');
    if (directory?.host?.(session))
        return REMOTE;
    return directory?.get(session) ?? session.header?.cwd;
}
import { realpathSync } from 'node:fs';
import { isAbsolute, normalize } from 'node:path';
import { scopeChainOf } from '@deepseek-ai/dsh-scope';
import { blockedFolder, validateLibrary } from './library.js';
export class PolicyError extends Error {
    status;
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}
export function canonical(path) {
    if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0'))
        return '';
    try {
        return realpathSync(path);
    }
    catch {
        return normalize(path);
    }
}
// An agent's workspace is anchored to its root session, never a tool's cwd argument.
export function workspaceOf(scope, cwd) {
    const chain = scopeChainOf(scope);
    let root;
    for (const item of chain.reverse()) {
        const path = agentPath(item);
        if (path === REMOTE)
            return REMOTE;
        if (path && !root)
            root = path;
    }
    return canonical(root ?? cwd);
}
export function emptyPolicy() {
    return {
        version: 1,
        revision: 0,
        library: [],
        discovery: { includeDshSkills: true, includeExternal: false },
        defaults: { skills: false, mcp: false },
        global: { skills: {}, mcp: {} },
        workspaces: {},
        approvals: {},
    };
}
const officeFormats = ['office-docx', 'office-pptx', 'office-xlsx'];
export function inheritedOfficeRule(state, workspace) {
    const local = state.workspaces[canonical(workspace)]?.skills ?? {};
    const global = state.global.skills;
    if (Object.hasOwn(local, 'office'))
        return;
    const hasLocal = officeFormats.some((name) => Object.hasOwn(local, name));
    if (!hasLocal &&
        (Object.hasOwn(global, 'office') || !officeFormats.some((name) => Object.hasOwn(global, name))))
        return;
    const values = officeFormats.map((name) => local[name] ?? global.office ?? global[name] ?? state.defaults.skills);
    return { enabled: values.every(Boolean), mixed: new Set(values).size > 1 };
}
// Only for one synchronous catalog pass. Do not retain a resolved path or a
// permission decision across an await, a policy change or a host switch.
export function permissionsFor(state, workspace = '') {
    const path = canonical(workspace);
    return (kind, key, sourceWorkspace = '') => {
        if (!state || state.blocked || workspace === REMOTE)
            return false;
        if (sourceWorkspace && canonical(sourceWorkspace) !== path)
            return false;
        if (blockedFolder(state, kind, key, path))
            return false;
        const rules = state.workspaces[path]?.[kind];
        if (rules && Object.hasOwn(rules, key))
            return rules[key];
        if (kind === 'skills' && key === 'office') {
            const inherited = inheritedOfficeRule(state, workspace);
            if (inherited)
                return inherited.enabled;
        }
        if (Object.hasOwn(state.global[kind], key))
            return state.global[kind][key];
        return state.defaults[kind];
    };
}
export function allowed(state, kind, key, workspace = '', sourceWorkspace = '') {
    return permissionsFor(state, workspace)(kind, key, sourceWorkspace);
}
function assertPolicy(state) {
    const safeKey = (key) => !['__proto__', 'constructor', 'prototype'].includes(key) && key.length > 0 && key.length <= 4096;
    function rules(value) {
        if (!record(value) || Object.keys(value).length > 10000)
            throw new Error('invalid rules');
        for (const [key, enabled] of Object.entries(value))
            if (!safeKey(key) || typeof enabled !== 'boolean')
                throw new Error('invalid rule');
    }
    if (!record(state) ||
        state.version !== 1 ||
        typeof state.revision !== 'number' ||
        !Number.isSafeInteger(state.revision) ||
        state.revision < 0)
        throw new Error('invalid policy');
    // Version 1 policies written before source selection migrate to DSH-only discovery.
    state.discovery ??= { includeExternal: false };
    if (!record(state.discovery) || typeof state.discovery.includeExternal !== 'boolean')
        throw new Error('invalid discovery options');
    if (!Object.hasOwn(state.discovery, 'includeDshSkills'))
        state.discovery.includeDshSkills = true;
    if (typeof state.discovery.includeDshSkills !== 'boolean')
        throw new Error('invalid DSH skill discovery option');
    if (!record(state.defaults) ||
        typeof state.defaults.skills !== 'boolean' ||
        typeof state.defaults.mcp !== 'boolean')
        throw new Error('invalid defaults');
    if (!record(state.global) || !record(state.workspaces) || !record(state.approvals))
        throw new Error('invalid policy maps');
    rules(state.global.skills);
    rules(state.global.mcp);
    state.library ??= [];
    validateLibrary(state.library);
    if (state.global.folders !== undefined)
        rules(state.global.folders);
    for (const [path, value] of Object.entries(state.workspaces)) {
        if (!isAbsolute(path) || !record(value))
            throw new Error('invalid workspace');
        rules(value.skills);
        rules(value.mcp);
        if (value.folders !== undefined)
            rules(value.folders);
    }
    for (const [key, hash] of Object.entries(state.approvals))
        if (!safeKey(key) || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))
            throw new Error('invalid approval');
    if (state.blocked !== undefined && typeof state.blocked !== 'boolean')
        throw new Error('invalid blocked state');
}
export function validateState(state) {
    assertPolicy(state);
    return state;
}
