import { sharedOwners } from './ownership.js';
import { resolveTranslationTarget } from './translation-target.js';
import { decodeInput } from './input.js';
const translated = () => ({});
import { randomUUID, createHash } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { canonical, permissionsFor, inheritedOfficeRule, PolicyError } from './policy.js';
import { publicMcp } from './discovery.js';
import { translationTargets } from './translations.js';
import { blockedFolder, editLibrary } from './library.js';
import { sourceLocation } from './source-location.js';
export const BASE = '/workspace-capabilities/v1';
const send = (response, status, value, etag) => {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...(etag ? { ETag: etag } : {}),
    });
    response.end(JSON.stringify(value));
};
async function body(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > 65536)
            throw new PolicyError('请求超过 64 KiB。', 413);
        chunks.push(chunk);
    }
    try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!value || Array.isArray(value) || typeof value !== 'object')
            throw new Error();
        return decodeInput(value);
    }
    catch {
        throw new PolicyError('请求不是有效的 JSON 对象。');
    }
}
async function observeSkills(runtime, workspace, workspaces) {
    if (workspace)
        return runtime.originalSnapshot({ cwd: workspace });
    const global = await runtime.originalSnapshot({});
    const globalSkills = new Map(global.skills.map((item) => [item.name, item]));
    const catalog = new Map(global.skills.map((item) => [item.name, { ...item }]));
    let complete = global.complete;
    for (const { path } of workspaces) {
        const observation = await runtime.originalSnapshot({ cwd: path });
        complete &&= observation.complete;
        for (const item of observation.skills) {
            const base = globalSkills.get(item.name);
            if (base && base.path === item.path && base.source === item.source && base.provider === item.provider)
                continue;
            let entry = catalog.get(item.name);
            if (!entry) {
                entry = { ...item, workspace: path };
                catalog.set(item.name, entry);
            }
            ;
            (entry.workspaceSources ??= []).push({
                workspace: path,
                path: item.path ?? '',
                source: item.source,
                resourceBase: item.resourceBase,
            });
        }
    }
    const skills = [...catalog.values()].sort((a, b) => a.name.localeCompare(b.name));
    return { skills, complete };
}
function skillLocations(item, workspace, roots) {
    const locations = new Map();
    for (const origin of [item, ...(item.workspaceSources ?? [])]) {
        const location = sourceLocation({
            kind: 'skills',
            name: item.name,
            file: origin.path ?? '',
            source: origin.source,
            workspace: origin.workspace ?? (origin.source?.startsWith('project-') ? workspace : ''),
            resourceBase: origin.resourceBase,
        }, roots);
        const id = JSON.stringify([location.workspace, location.path]);
        if (!locations.has(id))
            locations.set(id, location);
    }
    return [...locations.values()];
}
export function createApi(_ctx, store, discovery, runtime, { syncSources, translations, } = {}) {
    async function view(path = '', options = {}) {
        await translations?.prepareCache?.(options);
        const workspace = canonical(path), state = store.state;
        const workspaces = await discovery.workspaces();
        const roots = { home: discovery.home, dshHome: discovery.dshHome, workspaces };
        const observation = await observeSkills(runtime, workspace, workspaces);
        const rules = workspace ? (state.workspaces[workspace] ?? { skills: {}, mcp: {} }) : state.global;
        const globally = permissionsFor(state), locally = workspace ? permissionsFor(state, workspace) : globally;
        const skills = observation.skills.map((item) => ({
            ...translated(),
            name: item.name,
            description: item.description,
            source: item.source,
            ...(item.name === 'office' && inheritedOfficeRule(state, workspace)?.mixed
                ? { mixedOfficeRules: true }
                : {}),
            ...(item.workspaceSources && {
                workspaceSources: item.workspaceSources.map(({ workspace, path }) => ({ workspace, path })),
            }),
            locations: skillLocations(item, workspace, roots),
            path: item.path ?? '',
            provider: item.provider,
            rule: rules.skills[item.name] ?? null,
            global: globally('skills', item.name),
            enabled: locally('skills', item.name),
            invocation: item.invocation,
        }));
        // Read the native declaration catalog once, preserving overlapping namespaces.
        const schemas = discovery.rows.size ? discovery.schemas() : [];
        const managed = new Map((discovery.managed?.() ?? []).map((row) => [row.name, row.status?.state]));
        const mcp = [...discovery.rows.values()]
            .filter((row) => !row.external || state.discovery.includeExternal)
            .map((row) => {
            const tools = schemas.filter((tool) => tool.name.startsWith('mcp__' + row.namespace + '__'));
            return {
                ...translated(),
                ...publicMcp(row),
                rule: rules.mcp[row.id] ?? null,
                locations: [
                    sourceLocation({ kind: 'mcp', file: row.source, source: row.source, workspace: row.workspace }, roots),
                ],
                global: globally('mcp', row.id, row.workspace),
                enabled: runtime.rowAllowed(row, workspace),
                requested: locally('mcp', row.id, row.workspace),
                approved: row.native || state.approvals[row.id] === row.fingerprint,
                status: runtime.connectionStatus(row, tools.length > 0, managed.get(row.namespace)),
                tools: tools.length,
                toolDetails: tools.map((tool) => ({
                    ...translated(),
                    name: tool.name,
                    description: tool.description ?? '',
                })),
            };
        });
        const translation = translations?.info(options) ?? {
            available: false,
            model: null,
            error: undefined,
            target: resolveTranslationTarget(),
        };
        for (const skill of skills)
            skill.blockedBy = blockedFolder(state, 'skills', skill.name, workspace)?.name;
        for (const row of mcp)
            row.blockedBy = blockedFolder(state, 'mcp', row.id, workspace)?.name;
        const result = {
            revision: state.revision,
            library: state.library,
            folderRules: rules.folders ?? {},
            globalFolderRules: state.global.folders ?? {},
            defaults: state.defaults,
            discovery: state.discovery,
            workspace,
            workspaces,
            skills,
            mcp,
            translation,
            complete: observation.complete,
            scannedAt: discovery.scannedAt,
            issues: discovery.issues,
            error: store.error,
        };
        const targets = new Map(translationTargets(result).map((item) => [item.key, item]));
        for (const item of skills)
            item.translation =
                translations?.cached(targets.get('skill:' + item.name), translation.model, options) ?? null;
        for (const item of mcp) {
            item.translation =
                translations?.cached(targets.get('mcp:' + item.id), translation.model, options) ?? null;
            for (const tool of item.toolDetails)
                tool.translation =
                    translations?.cached(targets.get('tool:' + tool.name), translation.model, options) ?? null;
        }
        await translations?.flushIndex?.();
        return result;
    }
    async function action(data) {
        const workspace = data.workspace ? canonical(data.workspace) : '';
        if (data.workspace && !workspace)
            throw new PolicyError('工作区必须是绝对路径。');
        if (workspace) {
            try {
                if (!(await stat(workspace)).isDirectory())
                    throw new Error();
            }
            catch {
                throw new PolicyError('工作区目录不存在或不可访问。');
            }
        }
        if (data.action === 'refresh') {
            await discovery.scan();
            await runtime.changed();
            return view(workspace, data);
        }
        const known = await view(workspace);
        if (data.action === 'rule' || data.action === 'approve') {
            if (data.kind !== 'skills' && data.kind !== 'mcp')
                throw new PolicyError('能力类型无效。');
            const item = data.kind === 'skills'
                ? known.skills.find((it) => it.name === data.key)
                : known.mcp.find((it) => it.id === data.key);
            if (!item)
                throw new PolicyError('未发现此能力，请重新扫描。', 404);
            if (typeof data.value !== 'boolean' && data.value !== null)
                throw new PolicyError('规则必须为启用、禁用或继承。');
            if ('workspace' in item && item.workspace && workspace !== item.workspace && data.value === true)
                throw new PolicyError('此 MCP 来源于另一工作区，仅能在来源工作区启用。');
        }
        if (data.action === 'approve') {
            if (data.kind !== 'mcp' || data.value !== true || !data.key)
                throw new PolicyError('批准连接参数无效。');
            const old = discovery.rows.get(data.key);
            await discovery.scan();
            const current = discovery.rows.get(data.key);
            if (!current ||
                !old ||
                old.fingerprint !== current.fingerprint ||
                data.fingerprint !== current.fingerprint)
                throw new PolicyError('源配置已改变，请重新检查并批准。', 409);
            if (current.problem)
                throw new PolicyError(current.problem);
        }
        await store.update(data.revision, async (next) => {
            if (workspace) {
                const owners = sharedOwners(await discovery.workspaces(), workspace, data);
                if (owners.length && JSON.stringify(owners) !== JSON.stringify(data.confirmShared))
                    throw new PolicyError('多个工作区共用此目录，请刷新后确认授权范围。', 409);
            }
            if (data.action === 'library') {
                const knownIds = new Set([
                    ...known.skills.map((s) => 'skill:' + s.name),
                    ...known.mcp.map((m) => 'mcp:' + m.id),
                ]);
                try {
                    editLibrary(next, data, workspace, knownIds);
                }
                catch (error) {
                    throw new PolicyError(error instanceof Error ? error.message : '操作无效。');
                }
                return;
            }
            if (data.action === 'discovery') {
                if (typeof data.value !== 'boolean')
                    throw new PolicyError('发现来源开关无效。');
                const source = data.source ?? 'external';
                if (source === 'dsh')
                    next.discovery.includeDshSkills = data.value;
                else if (source === 'external')
                    next.discovery.includeExternal = data.value;
                else
                    throw new PolicyError('发现来源开关无效。');
                return;
            }
            if (data.action === 'workspace') {
                if (!workspace)
                    throw new PolicyError('请选择工作区。');
                next.workspaces[workspace] ??= { skills: {}, mcp: {} };
                return;
            }
            if (data.action === 'defaults') {
                if ((data.kind !== 'skills' && data.kind !== 'mcp') ||
                    typeof data.value !== 'boolean' ||
                    (workspace && data.scope !== 'global'))
                    throw new PolicyError('默认规则无效。');
                next.defaults[data.kind] = data.value;
                return;
            }
            if ((data.action !== 'rule' && data.action !== 'approve') ||
                !data.key ||
                (data.kind !== 'skills' && data.kind !== 'mcp') ||
                (typeof data.value !== 'boolean' && data.value !== null))
                throw new PolicyError('操作无效。');
            const container = workspace ? (next.workspaces[workspace] ??= { skills: {}, mcp: {} }) : next.global;
            if (data.value === null)
                delete container[data.kind][data.key];
            else
                container[data.kind][data.key] = data.value;
            if (data.action === 'approve') {
                const row = discovery.rows.get(data.key);
                if (!row || row.problem || row.fingerprint !== data.fingerprint)
                    throw new PolicyError('源配置已改变，请重新检查并批准。', 409);
                next.approvals[data.key] = row.fingerprint;
            }
        });
        if (data.action === 'discovery' && syncSources)
            await syncSources();
        else if (data.action !== 'library' || !['create', 'edit'].includes(data.operation ?? ''))
            await runtime.changed();
        return view(workspace, data);
    }
    async function selectedTargets(data) {
        if (!translations)
            throw new PolicyError('翻译服务尚未就绪。', 503);
        if (data.force !== undefined && typeof data.force !== 'boolean')
            throw new PolicyError('重新翻译参数无效。');
        if (!Array.isArray(data.keys) ||
            data.keys.length < 1 ||
            data.keys.length > 12 ||
            data.keys.some((key) => typeof key !== 'string') ||
            new Set(data.keys).size !== data.keys.length)
            throw new PolicyError('每次请选择 1–12 条说明。');
        const current = await view(data.workspace ?? '', data), targets = translationTargets(current);
        const items = data.keys.map((key) => targets.find((item) => item.key === key));
        if (items.some((item) => !item))
            throw new PolicyError('该能力已不在当前发现范围，请刷新后重试。', 404);
        return items.filter((item) => item !== undefined);
    }
    async function translate(data, signal, clear = false) {
        const items = await selectedTargets(data);
        const result = await translations[clear ? 'clear' : 'translate'](items, { ...data, signal });
        return { ...result, view: await view(data.workspace ?? '', data) };
    }
    // Short submission/poll requests leave the browser's HTTP/1 connections free.
    // Model calls and the shared eight-worker limit remain in TranslationService.
    const tasks = new Map();
    async function submitTask(data, signal) {
        const now = Date.now();
        for (const [id, task] of tasks)
            if (now - task.touched > 10 * 60 * 1000) {
                task.controller.abort();
                tasks.delete(id);
            }
        if (tasks.size >= 1024)
            throw new PolicyError('翻译任务队列已满，请稍后重试。', 429);
        const items = await selectedTargets(data);
        signal?.throwIfAborted();
        if (tasks.size >= 1024)
            throw new PolicyError('翻译任务队列已满，请稍后重试。', 429);
        const id = randomUUID(), controller = new AbortController(), task = { controller, touched: now, status: 'pending', options: data };
        tasks.set(id, task);
        // A task observes its own cancellation, not the short-lived submit connection.
        Promise.resolve()
            .then(() => translations.translate(items, { ...data, signal: controller.signal }))
            .then((result) => {
            task.result = result;
            task.status = 'done';
        }, (error) => {
            task.error = error;
            task.status = 'error';
        });
        return { id };
    }
    async function taskState(id) {
        const task = tasks.get(id);
        if (!task)
            throw new PolicyError('翻译任务已过期，请重试。', 404);
        task.touched = Date.now();
        if (task.status === 'error')
            throw task.error;
        if (task.status === 'pending')
            return { status: 'pending' };
        return {
            status: 'done',
            result: { ...task.result, view: await view(task.options.workspace ?? '', task.options) },
        };
    }
    function cancelTask(id) {
        const task = tasks.get(id);
        if (task) {
            task.controller.abort();
            tasks.delete(id);
        }
        return { cancelled: true };
    }
    const handler = async (request, response, peer) => {
        const rejection = !peer ? 401 : peer.principal?.kind === 'owner' ? undefined : 403;
        if (rejection !== undefined)
            return send(response, rejection, { error: '请使用受信任的 Harness 页面访问设置。' });
        const controller = new AbortController();
        const abort = () => {
            if (!response.writableEnded)
                controller.abort();
        };
        request.once('aborted', abort);
        response.once('close', abort);
        try {
            const url = new URL(request.url ?? '/', 'http://local');
            const options = {
                sessionId: url.searchParams.get('sessionId') ?? undefined,
                uiLocale: url.searchParams.get('uiLocale') ?? undefined,
                ...(url.searchParams.has('targetLanguage')
                    ? { targetLanguage: url.searchParams.get('targetLanguage') ?? '' }
                    : {}),
                ...(url.searchParams.has('provider')
                    ? {
                        selection: {
                            provider: url.searchParams.get('provider') ?? '',
                            model: url.searchParams.get('model') ?? '',
                        },
                    }
                    : {}),
            };
            if (request.method === 'GET' && url.pathname === BASE + '/state') {
                const result = await view(url.searchParams.get('workspace') ?? '', options);
                // A scan that found the same content does not change what settings display.
                // Always re-evaluate owner, sources, permissions and translations on the server.
                const digest = createHash('sha256')
                    .update(JSON.stringify({ ...result, scannedAt: undefined }))
                    .digest('base64url');
                const etag = 'W/"' + digest + '"';
                if (request.headers['if-none-match'] === etag) {
                    response.writeHead(304, { 'Cache-Control': 'no-store', ETag: etag });
                    response.end();
                    return;
                }
                return send(response, 200, result, etag);
            }
            if (request.method === 'GET' && url.pathname === BASE + '/translation/tasks')
                return send(response, 200, await taskState(url.searchParams.get('id') ?? ''));
            if (request.method !== 'POST' ||
                ![
                    BASE + '/action',
                    BASE + '/translate',
                    BASE + '/translation/clear',
                    BASE + '/translation/tasks',
                    BASE + '/translation/cancel',
                ].includes(url.pathname))
                return send(response, 404, { error: '接口不存在。' });
            if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] ?? ''))
                throw new PolicyError('请求必须使用 application/json。', 415);
            const data = await body(request);
            if (url.pathname === BASE + '/translation/tasks')
                return send(response, 200, await submitTask(data, controller.signal));
            if (url.pathname === BASE + '/translation/cancel')
                return send(response, 200, cancelTask(data.id ?? ''));
            return send(response, 200, url.pathname === BASE + '/action'
                ? await action(data)
                : await translate(data, controller.signal, url.pathname.endsWith('/clear')));
        }
        catch (error) {
            return send(response, error instanceof PolicyError ? error.status : 500, {
                error: error instanceof PolicyError ? error.message : '操作未完成，请刷新后重试。',
            });
        }
        finally {
            request.off('aborted', abort);
            response.off('close', abort);
        }
    };
    return {
        view,
        action,
        translate,
        clearTranslation: (data) => translate(data, undefined, true),
        submitTask,
        taskState,
        cancelTask,
        handler,
    };
}
