import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import config from '../utils/config';
import { LOGO_SRC } from '../utils/logoThemes';
import type { LogoMode, LogoTheme } from '../utils/logoThemes';

interface LogoContextType {
    mode: LogoMode;
    theme: LogoTheme;
    logo: string;
    refresh: () => Promise<void>;
}

const CACHE_KEY = 'g6:logoTheme';

const LogoContext = createContext<LogoContextType | null>(null);

const readCachedTheme = (): LogoTheme => {
    const cached = localStorage.getItem(CACHE_KEY);
    return cached && cached in LOGO_SRC ? (cached as LogoTheme) : 'default';
};

export const LogoProvider = ({ children }: { children: ReactNode }) => {
    const [state, setState] = useState<{ mode: LogoMode; theme: LogoTheme }>(() => ({
        mode: 'auto',
        theme: readCachedTheme(),
    }));

    const refresh = useCallback(async () => {
        try {
            const res = await fetch(`${config.URL}/settings/public`, { credentials: 'include' });
            if (!res.ok) return;
            const data = await res.json();
            if (!(data.logoTheme in LOGO_SRC)) return;
            localStorage.setItem(CACHE_KEY, data.logoTheme);
            setState({ mode: data.logoMode, theme: data.logoTheme });
        } catch {
        }
    }, []);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    return (
        <LogoContext.Provider value={{ ...state, logo: LOGO_SRC[state.theme], refresh }}>
            {children}
        </LogoContext.Provider>
    );
};

export const useLogo = () => {
    const ctx = useContext(LogoContext);
    if (!ctx) throw new Error('useLogo must be used within LogoProvider');
    return ctx;
};