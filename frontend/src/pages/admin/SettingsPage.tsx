import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faPalette, faSwatchbook, faXmark, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { toast } from 'sonner';
import config from '../../utils/config';
import { PageHeader } from '../../component/ui/PageHeader';
import { ColorsModal } from '../../component/ui/ColorsModal';
import { usePermission } from '../../hooks/usePermission';
import { useLogo } from '../../context/logoContext';
import { LOGO_SRC, LOGO_THEMES, LOGO_THEME_LABELS } from '../../utils/logoThemes';
import type { LogoMode, LogoTheme } from '../../utils/logoThemes';

interface PanelSettings {
    maxCharactersPerUser: number;
    logoMode: LogoMode;
    activeLogoTheme: LogoTheme;
    updatedBy: string | null;
    updatedAt: string | null;
}

type SettingId = 'maxCharactersPerUser' | 'logoMode';

interface SettingItem {
    id: SettingId;
    title: string;
    description: string;
    icon: IconDefinition;
    format: (s: PanelSettings) => string;
}

const CHARACTERS_LIMIT = { min: 1, max: 10 };

const SETTING_ITEMS: SettingItem[] = [
    {
        id: 'maxCharactersPerUser',
        title: 'Limit postaci dla konta Discord',
        description: 'Ile postaci może utworzyć jedno konto Discord.',
        icon: faUsers,
        format: s => String(s.maxCharactersPerUser),
    },
    {
        id: 'logoMode',
        title: 'Motyw logo',
        description: 'Automatycznie według kalendarza albo ręczny wybór.',
        icon: faPalette,
        format: s =>
            s.logoMode === 'auto'
                ? `Auto (${LOGO_THEME_LABELS[s.activeLogoTheme]})`
                : LOGO_THEME_LABELS[s.logoMode],
    },
];

export const SettingsPage = () => {
    const canManage = usePermission('canManagePanelSettings');
    const { refresh: refreshLogo } = useLogo();
    const [settings, setSettings] = useState<PanelSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeId, setActiveId] = useState<SettingId | null>(null);
    const [colorsOpen, setColorsOpen] = useState(false);
    const [draftMax, setDraftMax] = useState('1');
    const [draftMode, setDraftMode] = useState<LogoMode>('auto');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!canManage) {
            setLoading(false);
            return;
        }
        const controller = new AbortController();
        fetch(`${config.URL}/settings`, { credentials: 'include', signal: controller.signal })
            .then(async res => {
                if (!res.ok) throw new Error();
                setSettings(await res.json());
            })
            .catch(err => {
                if (err.name !== 'AbortError') toast.error('Nie można załadować ustawień');
            })
            .finally(() => setLoading(false));
        return () => controller.abort();
    }, [canManage]);

    useEffect(() => {
        if (!activeId) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !saving) setActiveId(null);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [activeId, saving]);

    const openItem = (item: SettingItem) => {
        if (!settings) return;
        setDraftMax(String(settings.maxCharactersPerUser));
        setDraftMode(settings.logoMode);
        setActiveId(item.id);
    };

    const parsedMax = Number(draftMax);
    const isMaxValid =
        Number.isInteger(parsedMax) && parsedMax >= CHARACTERS_LIMIT.min && parsedMax <= CHARACTERS_LIMIT.max;

    const isValid = activeId === 'maxCharactersPerUser' ? isMaxValid : true;
    const isDirty =
        settings !== null &&
        (activeId === 'maxCharactersPerUser'
            ? parsedMax !== settings.maxCharactersPerUser
            : draftMode !== settings.logoMode);

    const handleSave = async () => {
        if (!activeId || !isValid || !isDirty) return;
        setSaving(true);
        try {
            const body = activeId === 'maxCharactersPerUser' ? { maxCharactersPerUser: parsedMax } : { logoMode: draftMode };
            const res = await fetch(`${config.URL}/settings`, {
                method: 'PATCH',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                toast.error(data?.message ?? 'Błąd podczas zapisywania ustawień');
                return;
            }
            setSettings(data);
            setActiveId(null);
            if (activeId === 'logoMode') void refreshLogo();
            toast.success('Ustawienia zostały zapisane');
        } catch {
            toast.error('Błąd serwera');
        } finally {
            setSaving(false);
        }
    };

    if (!canManage) {
        return <div className="text-gray-400">Brak uprawnień do zarządzania ustawieniami panelu.</div>;
    }

    const activeItem = SETTING_ITEMS.find(i => i.id === activeId);

    return (
        <div>
            <PageHeader title="Ustawienia panelu" />

            {loading ? (
                <p className="text-gray-400 italic">Ładowanie...</p>
            ) : !settings ? (
                <p className="text-gray-400">Nie udało się pobrać ustawień.</p>
            ) : (
                <div className="flex flex-col gap-3 max-w-2xl">
                    {SETTING_ITEMS.map(item => (
                        <button
                            key={item.id}
                            onClick={() => openItem(item)}
                            className="flex items-center gap-4 bg-gray-800 hover:bg-gray-700 transition-colors rounded-lg shadow-lg px-5 py-4 text-left"
                        >
                            <div className="w-10 h-10 rounded-lg bg-gray-900 flex items-center justify-center shrink-0">
                                <FontAwesomeIcon icon={item.icon} className="text-red-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-white font-semibold text-sm">{item.title}</div>
                                <div className="text-gray-400 text-xs">{item.description}</div>
                            </div>
                            <span className="text-sm font-bold text-white bg-gray-900 rounded-lg px-3 py-1">
                                {item.format(settings)}
                            </span>
                            <FontAwesomeIcon icon={faChevronRight} className="text-gray-500 text-xs" />
                        </button>
                    ))}

                    <button
                        onClick={() => setColorsOpen(true)}
                        className="flex items-center gap-4 bg-gray-800 hover:bg-gray-700 transition-colors rounded-lg shadow-lg px-5 py-4 text-left"
                    >
                        <div className="w-10 h-10 rounded-lg bg-gray-900 flex items-center justify-center shrink-0">
                            <FontAwesomeIcon icon={faSwatchbook} className="text-red-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-white font-semibold text-sm">Lista kolorów</div>
                            <div className="text-gray-400 text-xs">
                                Zdefiniowane kolory używane m.in. do poziomów zagrożenia biznesów.
                            </div>
                        </div>
                        <FontAwesomeIcon icon={faChevronRight} className="text-gray-500 text-xs" />
                    </button>
                </div>
            )}

            {activeItem && settings && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget && !saving) setActiveId(null);
                    }}
                >
                    <div className="bg-gray-900 rounded-xl shadow-2xl w-[28rem] max-w-[95vw] p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-xl font-bold text-white">{activeItem.title}</h2>
                            <button
                                onClick={() => setActiveId(null)}
                                disabled={saving}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        </div>

                        <div className="flex flex-col gap-4">
                            {activeId === 'maxCharactersPerUser' ? (
                                <div>
                                    <label htmlFor="maxCharacters" className="text-gray-300 text-sm mb-1 block">
                                        Maksymalna liczba postaci
                                    </label>
                                    <input
                                        id="maxCharacters"
                                        type="number"
                                        autoFocus
                                        min={CHARACTERS_LIMIT.min}
                                        max={CHARACTERS_LIMIT.max}
                                        step={1}
                                        value={draftMax}
                                        onChange={e => setDraftMax(e.target.value)}
                                        onKeyDown={e => {
                                            if (e.key === 'Enter') handleSave();
                                        }}
                                        className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-red-600 text-sm"
                                    />
                                    <p className="text-gray-500 text-xs mt-1">
                                        Zakres: {CHARACTERS_LIMIT.min}-{CHARACTERS_LIMIT.max}. Obniżenie limitu nie usuwa istniejących
                                        postaci, blokuje tylko tworzenie nowych.
                                    </p>
                                    {!isMaxValid && (
                                        <p className="text-red-400 text-xs mt-1">Podaj liczbę całkowitą z dozwolonego zakresu.</p>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <button
                                        onClick={() => setDraftMode('auto')}
                                        className={`text-left rounded-lg border px-4 py-3 transition-colors ${
                                            draftMode === 'auto'
                                                ? 'border-red-600 bg-gray-800'
                                                : 'border-gray-700 bg-gray-800/40 hover:bg-gray-800'
                                        }`}
                                    >
                                        <div className="text-white text-sm font-semibold">
                                            Automatycznie (obecnie: {LOGO_THEME_LABELS[settings.activeLogoTheme]})
                                        </div>
                                        <div className="text-gray-500 text-xs mt-1">
                                            Boże Narodzenie: grudzień – 6 stycznia. Sylwester: 31 grudnia – 2 stycznia (ma pierwszeństwo).
                                            Wielkanoc: 14 dni przed niedzielą wielkanocną do poniedziałku wielkanocnego.
                                            Halloween: 15 października – 2 listopada.
                                        </div>
                                    </button>

                                    <div className="grid grid-cols-2 gap-2">
                                        {LOGO_THEMES.map(theme => (
                                            <button
                                                key={theme}
                                                onClick={() => setDraftMode(theme)}
                                                className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-3 transition-colors ${
                                                    draftMode === theme
                                                        ? 'border-red-600 bg-gray-800'
                                                        : 'border-gray-700 bg-gray-800/40 hover:bg-gray-800'
                                                }`}
                                            >
                                                <img src={LOGO_SRC[theme]} alt={LOGO_THEME_LABELS[theme]} className="h-16 w-auto object-contain" />
                                                <span className="text-xs text-gray-300">{LOGO_THEME_LABELS[theme]}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {settings.updatedAt && (
                                <p className="text-xs text-gray-500">
                                    Ostatnia zmiana: {new Date(settings.updatedAt).toLocaleString('pl-PL')}
                                    {settings.updatedBy ? ` (${settings.updatedBy})` : ''}
                                </p>
                            )}

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setActiveId(null)}
                                    disabled={saving}
                                    className="flex-1 py-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors text-sm"
                                >
                                    Anuluj
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={saving || !isDirty || !isValid}
                                    className="flex-1 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold transition-colors disabled:opacity-50 text-sm"
                                >
                                    {saving ? 'Zapisywanie...' : 'Zapisz'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {colorsOpen && <ColorsModal onClose={() => setColorsOpen(false)} />}
        </div>
    );
};