export const record = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
export function codeOf(error) {
    return record(error) ? error.code : undefined;
}
