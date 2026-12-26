export const LOGO_THEMES = ['default', 'christmas', 'newyear', 'easter', 'halloween'] as const;
export type LogoTheme = typeof LOGO_THEMES[number];

export const LOGO_MODES = ['auto', ...LOGO_THEMES] as const;
export type LogoMode = typeof LOGO_MODES[number];

const DAY_MS = 86_400_000;

const easterSunday = (year: number): number => {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(year, month - 1, day);
};

export const resolveAutoTheme = (now: Date = new Date()): LogoTheme => {
    const month = now.getMonth(); // 0-11
    const date = now.getDate();
    const today = Date.UTC(now.getFullYear(), month, date);

    if ((month === 11 && date === 31) || (month === 0 && date <= 2)) return 'newyear';

    if (month === 11 || (month === 0 && date <= 6)) return 'christmas';

    const easter = easterSunday(now.getFullYear());
    if (today >= easter - 14 * DAY_MS && today <= easter + DAY_MS) return 'easter';

    if ((month === 9 && date >= 15) || (month === 10 && date <= 2)) return 'halloween';

    return 'default';
};

export const resolveLogoTheme = (mode: LogoMode, now: Date = new Date()): LogoTheme =>
    mode === 'auto' ? resolveAutoTheme(now) : mode;