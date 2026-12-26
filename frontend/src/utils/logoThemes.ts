import defaultLogo from '../assets/logo/g6logo.png';
import christmasLogo from '../assets/logo/g6logo-christmas.png';
import newYearLogo from '../assets/logo/g6logo-newyear.png';
import easterLogo from '../assets/logo/g6logo-easter.png';
import halloweenLogo from '../assets/logo/g6logo-halloween.png';

export type LogoTheme = 'default' | 'christmas' | 'newyear' | 'easter' | 'halloween';
export type LogoMode = 'auto' | LogoTheme;

export const LOGO_SRC: Record<LogoTheme, string> = {
    default: defaultLogo,
    christmas: christmasLogo,
    newyear: newYearLogo,
    easter: easterLogo,
    halloween: halloweenLogo,
};

export const LOGO_THEME_LABELS: Record<LogoTheme, string> = {
    default: 'Standardowe',
    christmas: 'Bożonarodzeniowe',
    newyear: 'Sylwestrowe',
    easter: 'Wielkanocne',
    halloween: 'Halloweenowe',
};

export const LOGO_THEMES = Object.keys(LOGO_SRC) as LogoTheme[];