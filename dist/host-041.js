import { symbols } from '@deepseek-ai/cordis';
import { record } from './types.js';
function isSource(source) {
    return record(source) && typeof source.get === 'function' && typeof source.getAll === 'function';
}
export function toolSource(ctx) {
    const raw = Reflect.get(ctx.tools, symbols.original);
    const source = Reflect.get(raw, 'registrations');
    if (!isSource(source))
        throw new Error('当前宿主缺少工具来源接口。');
    return source;
}
export function narrowRoots(provider, select) {
    const original = Reflect.get(provider, 'roots');
    if (typeof original !== 'function')
        throw new Error('当前宿主缺少 Skill 来源接口。');
    Object.defineProperty(provider, 'roots', {
        value: async (cwd, signal) => {
            const roots = await original.call(provider, cwd, signal);
            if (!Array.isArray(roots) ||
                roots.some((root) => !record(root) ||
                    typeof root.path !== 'string' ||
                    typeof root.source !== 'string' ||
                    typeof root.rank !== 'number'))
                throw new Error('当前宿主 Skill 来源格式已改变。');
            return select(roots, cwd);
        },
    });
}
