import { useCallback, useEffect, useState } from 'react';
import config from '../utils/config';
import { BOOT_ENDPOINTS } from '../utils/bootEndpoints';

export const useBootData = (enabled: boolean) => {
    const [state, setState] = useState({ isDataReady: false, hasError: false });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        const ctrl = new AbortController();

        Promise.all(
            BOOT_ENDPOINTS.map(async ({ path, critical = false }) => {
                try {
                    const r = await fetch(`${config.URL}${path}`, { credentials: 'include', signal: ctrl.signal });
                    if (!r.ok && critical) throw new Error(path);
                } catch (e) {
                    if (critical) throw e;
                }
            })
        )
            .then(() => setState({ isDataReady: true, hasError: false }))
            .catch(() => {
                if (!ctrl.signal.aborted) setState({ isDataReady: false, hasError: true });
            });

        return () => ctrl.abort();
    }, [enabled, attempt]);

    const retry = useCallback(() => {
        setState({ isDataReady: false, hasError: false });
        setAttempt(a => a + 1);
    }, []);

    return { ...state, retry };
};