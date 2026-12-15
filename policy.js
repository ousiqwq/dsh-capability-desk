import { realpathSync } from 'node:fs';
import { isAbsolute, normalize } from 'node:path';
import { scopeChainOf } from '@deepseek-ai/dsh-scope';
import { blockedFolder, validateLibrary } from './library.js';

export class PolicyError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function canonical(path) {
  if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0')) return '';
  try { return realpathSync(path); } catch { return normalize(path); }
}
// An agent's workspace is anchored to its root session, never a tool's cwd argument.
export function workspaceOf(scope, cwd) {
  const chain = scopeChainOf(scope);
  for (const item of chain.reverse()) {
    const path = item?.session && (item.ctx?.get?.('workingDirectory')?.get(item.session) ?? item.session.header?.cwd);
    if (path) return canonical(path);
  }
  return canonical(cwd);
}
export function emptyPolicy() {
  return { version: 1, revision: 0, library: [], discovery: { includeDshSkills: true, includeExternal: false }, defaults: { skills: false, mcp: false }, global: { skills: {}, mcp: {} }, workspaces: {}, approvals: {} };
}
const officeFormats = ['office-docx', 'office-pptx', 'office-xlsx'];
export function inheritedOfficeRule(state, workspace) {
  const local = state.workspaces[canonical(workspace)]?.skills ?? {};
  const global = state.global.skills;
  if (Object.hasOwn(local, 'office')) return;
  const hasLocal = officeFormats.some(name => Object.hasOwn(local, name));
  if (!hasLocal && (Object.hasOwn(global, 'office') || !officeFormats.some(name => Object.hasOwn(global, name)))) return;
  const values = officeFormats.map(name => local[name] ?? global.office ?? global[name] ?? state.defaults.skills);
  return { enabled: values.every(Boolean), mixed: new Set(values).size > 1 };
}
export function allowed(state, kind, key, workspace = '', sourceWorkspace = '') {
  if (!state || state.blocked) return false;
  if (sourceWorkspace && canonical(sourceWorkspace) !== canonical(workspace)) return false;
  const path = canonical(workspace);
  if (blockedFolder(state, kind, key, path)) return false;
  const rules = state.workspaces[path]?.[kind];
  if (rules && Object.hasOwn(rules, key)) return rules[key];
  if (kind === 'skills' && key === 'office') {
    const inherited = inheritedOfficeRule(state, workspace);
    if (inherited) return inherited.enabled;
  }
  if (Object.hasOwn(state.global[kind], key)) return state.global[kind][key];
  return state.defaults[kind];
}
export function validateState(state) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const safeKey = key => !['__proto__', 'constructor', 'prototype'].includes(key) && key.length > 0 && key.length <= 4096;
  function rules(value) {
    if (!record(value) || Object.keys(value).length > 10000) throw new Error('invalid rules');
    for (const [key, enabled] of Object.entries(value)) if (!safeKey(key) || typeof enabled !== 'boolean') throw new Error('invalid rule');
  }
  if (!record(state) || state.version !== 1 || !Number.isSafeInteger(state.revision) || state.revision < 0) throw new Error('invalid policy');
  // Version 1 policies written before source selection migrate to DSH-only discovery.
  state.discovery ??= { includeExternal: false };
  if (!record(state.discovery) || typeof state.discovery.includeExternal !== 'boolean') throw new Error('invalid discovery options');
  if (!Object.hasOwn(state.discovery, 'includeDshSkills')) state.discovery.includeDshSkills = true;
  if (typeof state.discovery.includeDshSkills !== 'boolean') throw new Error('invalid DSH skill discovery option');
  if (!record(state.defaults) || typeof state.defaults.skills !== 'boolean' || typeof state.defaults.mcp !== 'boolean') throw new Error('invalid defaults');
  if (!record(state.global) || !record(state.workspaces) || !record(state.approvals)) throw new Error('invalid policy maps');
  rules(state.global.skills); rules(state.global.mcp);
  state.library ??= [];
  validateLibrary(state.library);
  if (state.global.folders) rules(state.global.folders);
  for (const [path, value] of Object.entries(state.workspaces)) {
    if (!isAbsolute(path) || !record(value)) throw new Error('invalid workspace');
    rules(value.skills); rules(value.mcp);
    if (value.folders) rules(value.folders);
  }
  for (const [key, hash] of Object.entries(state.approvals)) if (!safeKey(key) || !/^[a-f0-9]{64}$/.test(hash)) throw new Error('invalid approval');
  return state;
}
