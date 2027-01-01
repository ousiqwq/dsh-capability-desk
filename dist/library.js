import { randomUUID } from 'node:crypto';
// Unlisted capabilities live at the root in discovery order until explicitly organized.
const indexes = new WeakMap();
function index(library) {
    let nodes = indexes.get(library);
    if (!nodes) {
        nodes = new Map(library.map((node) => [node.id, node]));
        indexes.set(library, nodes);
    }
    return nodes;
}
export function blockedFolder(state, kind, key, workspace) {
    if (!state.library?.length)
        return;
    const nodes = index(state.library);
    let node = nodes.get((kind === 'skills' ? 'skill:' : 'mcp:') + key);
    while (node?.parent) {
        const folder = nodes.get(node.parent);
        if ((state.workspaces[workspace]?.folders?.[folder.id] ?? state.global.folders?.[folder.id]) === false)
            return folder;
        node = folder;
    }
}
const isFolder = (id) => typeof id === 'string' && id.startsWith('folder:');
function check(ok, message) {
    if (!ok)
        throw new Error(message);
}
function folderFields(name, description) {
    check(typeof name === 'string' && name.trim() && name.length <= 128, '请填写有效的文件夹名称。');
    check(typeof description === 'string' && description.length <= 1024, '文件夹描述过长。');
    return { name: name.trim(), description: description.trim() };
}
export function validateLibrary(library) {
    check(Array.isArray(library), '无效的文件夹结构。');
    const nodes = new Map();
    for (const node of library) {
        check(node &&
            typeof node.id === 'string' &&
            /^(folder|skill|mcp):.+/u.test(node.id) &&
            typeof node.parent === 'string' &&
            !nodes.has(node.id), '无效的文件夹条目。');
        if (isFolder(node.id))
            folderFields(node.name, node.description);
        nodes.set(node.id, node);
    }
    const checked = new Set();
    for (const entry of library) {
        let node = entry;
        const path = new Set();
        while (node && !checked.has(node.id)) {
            check(!path.has(node.id), '不能将文件夹移入自身或其子文件夹。');
            path.add(node.id);
            if (!node.parent)
                break;
            check(isFolder(node.parent) && nodes.has(node.parent), '目标文件夹不存在。');
            node = nodes.get(node.parent);
        }
        for (const id of path)
            checked.add(id);
    }
}
export function editLibrary(state, edit, workspace, known) {
    const nodes = state.library;
    const find = (id) => nodes.find((node) => node.id === id);
    const { operation, id = '', parent = '', anchor = '', after = false } = edit;
    check(typeof operation === 'string' &&
        typeof id === 'string' &&
        typeof parent === 'string' &&
        typeof anchor === 'string', '操作无效。');
    const node = find(id);
    const folder = isFolder(id) ? node : undefined;
    const nameAvailable = (name, container) => check(!nodes.some((n) => (operation === 'create' || n !== node) &&
        isFolder(n.id) &&
        n.parent === container &&
        n.name === name), '此处已有同名文件夹。');
    if (['create', 'move'].includes(operation))
        check(parent === '' || (isFolder(parent) && find(parent)), '目标文件夹不存在。');
    if (operation === 'create' || operation === 'edit') {
        const fields = folderFields(edit.name, edit.description);
        if (operation === 'edit') {
            check(folder, '文件夹不存在。');
            nameAvailable(fields.name, folder.parent);
            Object.assign(folder, fields);
        }
        else {
            nameAvailable(fields.name, parent);
            nodes.push({ id: 'folder:' + randomUUID(), parent, ...fields });
        }
    }
    else if (operation === 'gate') {
        check(folder && (typeof edit.value === 'boolean' || edit.value === null), '无效的文件夹开关。');
        const scope = workspace ? (state.workspaces[workspace] ??= { skills: {}, mcp: {} }) : state.global;
        scope.folders ??= {};
        if (edit.value === null)
            delete scope.folders[id];
        else
            scope.folders[id] = edit.value;
    }
    else if (operation === 'move') {
        check(folder || known.has(id), '未发现此能力，请重新扫描。');
        check(!anchor ||
            (anchor !== id &&
                (find(anchor)?.parent === parent || (!find(anchor) && !parent && known.has(anchor)))), '目标位置已改变。');
        if (folder) {
            for (let p = parent; p; p = find(p).parent)
                check(p !== id, '不能将文件夹移入自身或其子文件夹。');
            nameAvailable(folder.name, parent);
        }
        // Materialize the implicit root order before inserting around a discovered leaf.
        if (!parent) {
            const placed = new Set(nodes.map((n) => n.id));
            for (const key of known)
                if (!placed.has(key))
                    nodes.push({ id: key, parent: '' });
        }
        const current = find(id);
        if (current)
            nodes.splice(nodes.indexOf(current), 1);
        const at = anchor ? nodes.indexOf(find(anchor)) + Number(after === true) : nodes.length;
        nodes.splice(at, 0, { ...(current || { id }), parent });
    }
    else if (operation === 'dissolve') {
        check(folder, '文件夹不存在。');
        const children = nodes.filter((n) => n.parent === id);
        for (const child of children)
            if (isFolder(child.id))
                check(!nodes.some((n) => n !== folder && n.parent === folder.parent && isFolder(n.id) && n.name === child.name), '上一级已有同名文件夹，请先重命名。');
        const rest = nodes.filter((n) => n.parent !== id);
        rest.splice(rest.indexOf(folder), 1, ...children.map((n) => ({ ...n, parent: folder.parent })));
        state.library = rest;
        for (const scope of [state.global, ...Object.values(state.workspaces)])
            if (scope.folders)
                delete scope.folders[id];
    }
    else
        throw new Error('操作无效。');
    indexes.delete(nodes);
}
