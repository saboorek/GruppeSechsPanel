export const normalizeHex = (input: string): string | null => {
    const raw = input.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(raw)) {
        return `#${raw.split('').map(c => c + c).join('').toUpperCase()}`;
    }
    if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw.toUpperCase()}`;
    return null;
};