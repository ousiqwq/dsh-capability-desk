import { record } from './types.js';
import { toolSource } from './host-041.js';
import { createHash } from 'node:crypto';
import { REMOTE } from './policy.js';
import { createMcpLifecycle, connectionLabel } from './mcp-lifecycle.js';
import { scopeOf } from '@deepseek-ai/dsh-scope';
import { symbols } from '@deepseek-ai/cordis';
import { allowed, permissionsFor, workspaceOf } from './policy.js';
import { isDshSkillSource } from './skill-provider.js';
export function createRuntime(ctx, store, discovery) {
    const skills = ctx.skills;
    // Cordis returns a new method proxy on every read. Own the hooks on the raw
    // service, while calls still use the scoped receiver supplied by Cordis.
    const skillTarget = Reflect.get(skills, symbols.original);
    const sourceView = toolSource(ctx);
    // v1.2.0–1.2.1 could leave these exact two wrappers behind. Recognize both
    // frozen bodies before recovering the native methods; keep unrelated hooks.
    const source = (method) => createHash('sha256').update(Function.prototype.toString.call(method).replace(/\r\n/g, '\n')).digest('hex');
    const legacyPolicy = source(skillTarget.snapshot) === '6e9752d1dd19c4a5894057a2ef555fe5b1b07a0e60a236a78c18e9fcee1d280b' &&
        source(skillTarget.get) === 'd6f1ec31f90b027195ec1e423e05ed65e8ad5d5ac92933163706b013f981bccd';
    const originalSnapshot = legacyPolicy
        ? Object.getPrototypeOf(skillTarget).snapshot
        : skillTarget.snapshot;
    const originalGet = legacyPolicy
        ? Object.getPrototypeOf(skillTarget).get
        : skillTarget.get;
    const snapshotDescriptor = legacyPolicy
        ? undefined
        : Object.getOwnPropertyDescriptor(skillTarget, 'snapshot');
    const getDescriptor = legacyPolicy ? undefined : Object.getOwnPropertyDescriptor(skillTarget, 'get');
    const clients = createMcpLifecycle(ctx);
    let closed = false, pending = Promise.resolve();
    function sourceAllowed(item) {
        if (isDshSkillSource(item.source))
            return store.state.discovery?.includeDshSkills !== false;
        return (item.provider !== 'workspace-capabilities-filesystem' || store.state.discovery?.includeExternal === true);
    }
    function lookup(options, receiver) {
        return options.host !== undefined
            ? REMOTE
            : workspaceOf(options.scope ?? scopeOf(Reflect.get(receiver, 'ctx') ?? ctx), options.cwd);
    }
    function rowAllowed(row, workspace) {
        return ((!row.external || store.state.discovery?.includeExternal === true) &&
            (row.native || (!!row.config && !row.problem && store.state.approvals[row.id] === row.fingerprint)) &&
            allowed(store.state, 'mcp', row.id, workspace, row.workspace));
    }
    function toolAllowed(name, workspace, args) {
        if (name.startsWith('mcp__')) {
            const matches = discovery.matching(name);
            return matches.length > 0 && matches.every((row) => rowAllowed(row, workspace));
        }
        if (['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(name)) {
            const matches = [...discovery.rows.values()].filter((row) => record(args) && row.namespace === args.server);
            return matches.length > 0 && matches.every((row) => rowAllowed(row, workspace));
        }
        return true;
    }
    async function snapshot(options = {}) {
        const workspace = lookup(options, this);
        const result = await originalSnapshot.call(this, options);
        if (closed)
            return result;
        if (lookup(options, this) !== workspace)
            return { ...result, complete: false, skills: [] };
        const can = permissionsFor(store.state, workspace);
        return {
            ...result,
            skills: result.skills.filter((item) => sourceAllowed(item) && can('skills', item.name)),
        };
    }
    async function get(name, options = {}) {
        if (closed)
            return originalGet.call(this, name, options);
        const workspace = lookup(options, this);
        if (!allowed(store.state, 'skills', name, workspace))
            return undefined;
        const skill = await originalGet.call(this, name, options);
        return skill &&
            lookup(options, this) === workspace &&
            sourceAllowed(skill) &&
            allowed(store.state, 'skills', name, workspace)
            ? skill
            : undefined;
    }
    // Own only these instance wrappers. No installed DSH source is modified.
    skillTarget.snapshot = snapshot;
    skillTarget.get = get;
    ctx.effect(() => () => {
        closed = true;
        if (skillTarget.snapshot === snapshot) {
            if (snapshotDescriptor)
                Object.defineProperty(skillTarget, 'snapshot', snapshotDescriptor);
            else
                Reflect.deleteProperty(skillTarget, 'snapshot');
        }
        if (skillTarget.get === get) {
            if (getDescriptor)
                Object.defineProperty(skillTarget, 'get', getDescriptor);
            else
                Reflect.deleteProperty(skillTarget, 'get');
        }
    }, 'capabilities: skill policy');
    // Native and PTC roots both include the same ToolSource. A scope's own load_tools
    // registrations do not inherit restrict(). Filter that last boundary too,
    // without changing root selection or the management catalog.
    const readAll = sourceView.getAll, readOne = sourceView.get;
    const catalogSchemas = () => readAll.call(sourceView);
    const resources = new Set(['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource']);
    function visibility(scope) {
        let workspace;
        return (name) => {
            if (closed || (!name.startsWith('mcp__') && !resources.has(name)))
                return true;
            const path = (workspace ??= workspaceOf(scope));
            if (resources.has(name))
                return [...discovery.rows.values()].some((row) => rowAllowed(row, path));
            return toolAllowed(name, path);
        };
    }
    function filteredAll(scope) {
        const visible = visibility(scope);
        return readAll.call(this, scope).filter((tool) => visible(tool.name));
    }
    function filteredOne(name, scope) {
        return visibility(scope)(name) ? readOne.call(this, name, scope) : undefined;
    }
    sourceView.getAll = filteredAll;
    sourceView.get = filteredOne;
    ctx.effect(() => () => {
        closed = true;
        if (sourceView.getAll === filteredAll)
            sourceView.getAll = readAll;
        if (sourceView.get === filteredOne)
            sourceView.get = readOne;
    }, 'capabilities: scoped tool declarations');
    ctx.tools.guard((exec) => (!exec.name.startsWith('mcp__') && !resources.has(exec.name)) ||
        toolAllowed(exec.name, workspaceOf(exec.agent), exec.arguments)
        ? undefined
        : '此工作区的 Skill 与 MCP 设置已禁用该 MCP，或尚未批准连接。');
    ctx.inject(['systemPrompt'], (child) => {
        child.on('system-prompt/assemble', async (_assembly, context, next) => {
            const result = await next();
            const workspace = workspaceOf(context.scope);
            const allowedRows = [...discovery.rows.values()].filter((row) => rowAllowed(row, workspace));
            return {
                ...result,
                ...('tools' in result && Array.isArray(result.tools)
                    ? {
                        tools: result.tools.filter((tool) => {
                            // Shared resource tools remain visible when at least one server is available.
                            if (['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(tool.name))
                                return allowedRows.length > 0;
                            return toolAllowed(tool.name, workspace);
                        }),
                    }
                    : {}),
                sections: result.sections.flatMap((section) => {
                    if (section.name.startsWith('mcp:')) {
                        return allowedRows.some(({ namespace }) => section.name === 'mcp:' + namespace || section.name === 'mcp:' + namespace + ':tools')
                            ? [section]
                            : [];
                    }
                    if (section.name === 'mcp-resource-servers')
                        return allowedRows.length
                            ? [
                                {
                                    ...section,
                                    text: 'Available MCP resource servers for this workspace: ' +
                                        JSON.stringify([...new Set(allowedRows.map((row) => row.namespace))]) +
                                        '. Use these names as the server argument for MCP resource tools.',
                                },
                            ]
                            : [];
                    return [section];
                }),
            };
        });
    });
    const restrictions = new Map();
    let queued = false;
    function updateRestrictions() {
        if (closed)
            return;
        // Reuse one catalog and one decision per directory for this synchronous pass only.
        const decisions = new Map();
        let names;
        for (const agent of ctx.get('agents')?.list() ?? []) {
            if (!agent.ctx || !agent.session)
                continue;
            const workspace = workspaceOf(agent);
            let decision = decisions.get(workspace);
            if (!decision) {
                names ??= catalogSchemas()
                    .map((tool) => tool.name)
                    .filter((name) => name.startsWith('mcp__'))
                    .sort();
                const denied = names.filter((name) => !toolAllowed(name, workspace));
                decision = { denied, signature: JSON.stringify(denied) };
                decisions.set(workspace, decision);
            }
            const { denied, signature } = decision;
            const previous = restrictions.get(agent);
            if (previous?.signature === signature)
                continue;
            previous?.dispose();
            const dispose = denied.length ? agent.ctx.tools.restrict({ deny: denied }) : () => { };
            restrictions.set(agent, { signature, dispose });
        }
    }
    function scheduleRestrictions() {
        if (queued || closed)
            return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            updateRestrictions();
        });
    }
    // Refresh at the host's turn boundary. Attached directories never imply a grant.
    ctx.on('agent/pre-step', async ({ step }, next) => {
        if (step === 1)
            updateRestrictions();
        return await next();
    });
    ctx.on('tools/change', scheduleRestrictions);
    ctx.on('agent/created', () => {
        scheduleRestrictions();
        return undefined;
    });
    ctx.on('session/event', (_session, event) => {
        if (event.type === 'workspace-root/change' || event.type === 'environment/change')
            scheduleRestrictions();
    });
    ctx.on('agent/disposed', ({ agent }) => {
        restrictions.get(agent)?.dispose();
        restrictions.delete(agent);
    });
    async function reconcile() {
        if (closed)
            return;
        const workspaces = ['', ...(await discovery.workspaces()).map((item) => item.path)];
        const desired = new Map([...discovery.rows.values()]
            .filter((row) => !row.native && workspaces.some((workspace) => rowAllowed(row, workspace)))
            .map((row) => [row.id, row]));
        for (const [id, fingerprint] of clients.entries()) {
            if (desired.get(id)?.fingerprint !== fingerprint)
                await clients.remove(id);
        }
        // A disposal can await native cleanup. Recheck the current source and policy
        // before starting anything else, including approvals revoked in another tab.
        for (const [id, row] of desired) {
            if (closed || discovery.rows.get(id) !== row || clients.has(id))
                continue;
            if (workspaces.some((workspace) => rowAllowed(row, workspace)))
                clients.mount(row);
        }
        scheduleRestrictions();
    }
    function sync() {
        pending = pending.then(reconcile, reconcile);
        return pending;
    }
    function changed() {
        scheduleRestrictions();
        ctx.emit('skills/change');
        ctx.emit('system-prompt/change');
        return sync();
    }
    ctx.effect(() => async () => {
        closed = true;
        for (const entry of restrictions.values())
            entry.dispose();
        restrictions.clear();
        try {
            await pending;
        }
        finally {
            await clients.close();
        }
    }, 'capabilities: managed MCP lifecycle');
    return {
        originalSchemas: catalogSchemas,
        originalSnapshot: async (options = {}) => {
            const result = await originalSnapshot.call(skills, options);
            return { ...result, skills: result.skills.filter(sourceAllowed) };
        },
        rowAllowed,
        toolAllowed,
        changed,
        sync,
        connectionStatus(row, hasTools, managedStatus) {
            if (closed)
                return 'disconnected';
            const available = hasTools ?? discovery.schemas().some((tool) => tool.name.startsWith('mcp__' + row.namespace + '__'));
            if (row.native)
                return connectionLabel(managedStatus, available, true);
            return connectionLabel(clients.current(row), available, false);
        },
    };
}
