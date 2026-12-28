import config from './config';

export async function apiRequest<T = any>(
    path: string,
    init: { method?: string; body?: unknown } = {}
): Promise<{ ok: boolean; data: T | null }> {
    try {
        const hasBody = init.body !== undefined;
        const res = await fetch(`${config.URL}${path}`, {
            method: init.method ?? 'GET',
            credentials: 'include',
            headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
            body: hasBody ? JSON.stringify(init.body) : undefined,
        });
        const data = await res.json().catch(() => null);
        return { ok: res.ok, data };
    } catch {
        return { ok: false, data: null };
    }
}