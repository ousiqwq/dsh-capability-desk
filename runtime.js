import { scopeOf } from '@deepseek-ai/dsh-scope';
import { symbols } from '@deepseek-ai/cordis';
import * as nativeMcp from '@deepseek-ai/dsh-mcp-client';
import { allowed, workspaceOf } from './policy.js';
import { isDshSkillSource } from './skill-provider.js';

export function createRuntime(ctx, store, discovery) {
  const skills = ctx.skills;
  // Cordis returns a new method proxy on every read. Own the hooks on the raw
  // service, while calls still use the scoped receiver supplied by Cordis.
  const skillTarget = skills[symbols.original];
  // v1.2.0–1.2.1 could leave these exact two wrappers behind. Recognize both
  // frozen bodies before recovering the native methods; keep unrelated hooks.
  const source = method => Function.prototype.toString.call(method).replace(/\r\n/g, '\n');
  const legacyPolicy = source(skillTarget.snapshot) === source(snapshot) && source(skillTarget.get) === source(get);
  const originalSnapshot = legacyPolicy ? Object.getPrototypeOf(skillTarget).snapshot : skillTarget.snapshot;
  const originalGet = legacyPolicy ? Object.getPrototypeOf(skillTarget).get : skillTarget.get;
  const snapshotDescriptor = legacyPolicy ? undefined : Object.getOwnPropertyDescriptor(skillTarget, 'snapshot');
  const getDescriptor = legacyPolicy ? undefined : Object.getOwnPropertyDescriptor(skillTarget, 'get');
  const active = new Map(); let closed = false, pending = Promise.resolve();
  function sourceAllowed(item) {
    if (isDshSkillSource(item.source)) return store.state.discovery?.includeDshSkills !== false;
    return item.provider !== 'workspace-capabilities-filesystem' || store.state.discovery?.includeExternal === true;
  }
  function lookup(options, receiver) { return workspaceOf(options.scope ?? scopeOf(receiver?.ctx ?? ctx), options.cwd); }
  function rowAllowed(row, workspace) {
    return (!row.external || store.state.discovery?.includeExternal === true) && allowed(store.state, 'mcp', row.id, workspace, row.workspace) &&
      (row.native || (!row.problem && store.state.approvals[row.id] === row.fingerprint));
  }
  function toolAllowed(name, workspace, args) {
    if (name.startsWith('mcp__')) {
      const matches = discovery.matching(name);
      return matches.length > 0 && matches.every(row => rowAllowed(row, workspace));
    }
    if (['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(name)) {
      const matches = [...discovery.rows.values()].filter(row => row.namespace === args?.server);
      return matches.length > 0 && matches.every(row => rowAllowed(row, workspace));
    }
    return true;
  }
  async function snapshot(options = {}) {
    const result = await originalSnapshot.call(this, options);
    const workspace = lookup(options, this);
    return { ...result, skills: result.skills.filter(item => sourceAllowed(item) && allowed(store.state, 'skills', item.name, workspace)) };
  }
  async function get(name, options = {}) {
    const workspace = lookup(options, this);
    if (!allowed(store.state, 'skills', name, workspace)) return undefined;
    const skill = await originalGet.call(this, name, options);
    return skill && sourceAllowed(skill) && allowed(store.state, 'skills', name, workspace) ? skill : undefined;
  }
  // Own only these instance wrappers. No installed DSH source is modified.
  skillTarget.snapshot = snapshot; skillTarget.get = get;
  ctx.effect(() => () => {
    if (skillTarget.snapshot === snapshot) {
      if (snapshotDescriptor) Object.defineProperty(skillTarget, 'snapshot', snapshotDescriptor);
      else delete skillTarget.snapshot;
    }
    if (skillTarget.get === get) {
      if (getDescriptor) Object.defineProperty(skillTarget, 'get', getDescriptor);
      else delete skillTarget.get;
    }
  }, 'capabilities: skill policy');
  // rc.2 roots both include the same ToolSource. A scope's own load_tools
  // registrations do not inherit restrict(). Filter that last boundary too,
  // without changing root selection or the management catalog.
  const sourceView = ctx.tools[symbols.original].registrations;
  if (!sourceView?.getAll || !sourceView?.get) throw new Error('当前宿主缺少工具来源接口。');
  const readAll = sourceView.getAll, readOne = sourceView.get;
  const catalogSchemas = () => readAll.call(sourceView);
  const resources = new Set(['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource']);
  function visible(name, scope) {
    if (closed || (!name.startsWith('mcp__') && !resources.has(name))) return true;
    const workspace = workspaceOf(scope);
    if (resources.has(name)) return [...discovery.rows.values()].some(row => rowAllowed(row, workspace));
    return toolAllowed(name, workspace);
  }
  function filteredAll(scope) {
    return readAll.call(this, scope).filter(tool => visible(tool.name, scope));
  }
  function filteredOne(name, scope) {
    return visible(name, scope) ? readOne.call(this, name, scope) : undefined;
  }
  sourceView.getAll = filteredAll;
  sourceView.get = filteredOne;
  ctx.effect(() => () => {
    closed = true;
    if (sourceView.getAll === filteredAll) sourceView.getAll = readAll;
    if (sourceView.get === filteredOne) sourceView.get = readOne;
  }, 'capabilities: scoped tool declarations');
  ctx.tools.guard(exec => toolAllowed(exec.name, workspaceOf(exec.agent), exec.arguments)
    ? undefined : '此工作区的 Skill 与 MCP 设置已禁用该 MCP，或尚未批准连接。');

  ctx.inject(['systemPrompt'], child => {
    child.on('system-prompt/assemble', async (assembly, context, next) => {
      const result = await next(); const workspace = workspaceOf(context.scope);
      const allowedRows = [...discovery.rows.values()].filter(row => rowAllowed(row, workspace));
      return { ...result,
        ...(Array.isArray(result.tools) ? {tools: result.tools.filter(tool => {
          // Shared resource tools remain visible when at least one server is available.
          if (['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(tool.name)) return allowedRows.length > 0;
          return toolAllowed(tool.name, workspace);
        })} : {}),
        sections: result.sections.flatMap(section => {
          if (section.name.startsWith('mcp:')) {
            return allowedRows.some(({ namespace }) => section.name === 'mcp:' + namespace ||
              section.name === 'mcp:' + namespace + ':tools') ? [section] : [];
          }
          if (section.name === 'mcp-resource-servers') return allowedRows.length ? [{ ...section,
            text: 'Available MCP resource servers for this workspace: ' + JSON.stringify([...new Set(allowedRows.map(row => row.namespace))]) + '. Use these names as the server argument for MCP resource tools.' }] : [];
          return [section];
        })
      };
    });
  });
  const restrictions = new Map(); let queued = false;
  function updateRestrictions() {
    if (closed) return;
    for (const agent of ctx.get('agents')?.list() ?? []) {
      if (!agent.ctx || !agent.session) continue;
      const workspace = workspaceOf(agent);
      const denied = catalogSchemas().map(tool => tool.name).filter(name => name.startsWith('mcp__') && !toolAllowed(name, workspace)).sort();
      const signature = JSON.stringify(denied), previous = restrictions.get(agent);
      if (previous?.signature === signature) continue;
      previous?.dispose();
      const dispose = denied.length ? agent.ctx.tools.restrict({ deny: denied }) : () => {};
      restrictions.set(agent, { signature, dispose });
    }
  }
  function scheduleRestrictions() {
    if (queued || closed) return; queued = true;
    queueMicrotask(() => { queued = false; updateRestrictions(); });
  }
  ctx.on('tools/change', scheduleRestrictions);
  ctx.on('agent/created', scheduleRestrictions);
  ctx.on('session/event', (_session, event) => {
    if (event.type === 'workspace-root/change') scheduleRestrictions();
  });
  ctx.on('agent/disposed', ({ agent }) => { restrictions.get(agent)?.dispose(); restrictions.delete(agent); });
  async function reconcile() {
    if (closed) return;
    const workspaces = (await discovery.workspaces()).map(item => item.path);
    const desired = new Map([...discovery.rows.values()].filter(row => !row.native &&
      ['', ...workspaces].some(workspace => rowAllowed(row, workspace))).map(row => [row.id, row]));
    for (const [id, connection] of active) {
      const row = desired.get(id);
      if (!row || row.fingerprint !== connection.fingerprint) {
        active.delete(id); await connection.fiber.dispose();
      }
    }
    for (const [id, row] of desired) {
      if (active.has(id) || closed) continue;
      const connection = { fingerprint: row.fingerprint, status: 'connecting', fiber: null };
      const plugin = { name: 'workspace-mcp-' + id, inject: nativeMcp.inject,
        async apply(child) {
          try { await nativeMcp.apply(child, nativeMcp.Config(row.config)); connection.status = 'connected'; }
          catch { connection.status = 'error'; /* Native logs may contain credentials; API uses a fixed message. */ }
        }
      };
      connection.fiber = ctx.plugin(plugin); active.set(id, connection);
      // Activation runs independently: an unreachable MCP must not block the settings API.
      connection.fiber.await().catch(() => { connection.status = 'error'; });
    }
    scheduleRestrictions();
  }
  function sync() { pending = pending.then(reconcile, reconcile); return pending; }
  function changed() {
    scheduleRestrictions(); ctx.emit('skills/change'); ctx.emit('system-prompt/change');
    return sync();
  }
  ctx.effect(() => async () => {
    closed = true;
    for (const entry of restrictions.values()) entry.dispose(); restrictions.clear();
    await pending;
    await Promise.allSettled([...active.values()].map(entry => entry.fiber.dispose())); active.clear();
  }, 'capabilities: managed MCP lifecycle');
  return { originalSchemas: catalogSchemas, originalSnapshot: async options => { const result = await originalSnapshot.call(skills, options); return { ...result, skills: result.skills.filter(sourceAllowed) }; }, rowAllowed, toolAllowed, changed, sync,
    connectionStatus(row) {
      const entry = active.get(row.id);
      if (row.native) return discovery.schemas().some(tool => tool.name.startsWith('mcp__' + row.namespace + '__')) ? 'native' : 'configured';
      if (!entry) return 'disconnected';
      if (entry.status === 'connected' && !discovery.schemas().some(tool => tool.name.startsWith('mcp__' + row.namespace + '__'))) return 'connected-no-tools';
      return entry.status;
    }
  };
}
