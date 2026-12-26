import { useEffect, useRef, useState } from 'react';
import { Transition } from '@headlessui/react';
import g6logo from '../../assets/logo/g6logo.png';

interface SystemBootLoaderProps {
    isDataReady: boolean;
    hasError?: boolean;
    onRetry?: () => void;
    onComplete: () => void;
    logoSrc?: string;
    minDurationMs?: number;
}

const BOOT_SEQUENCE = [
    { text: 'Sprawdzanie aktualizacji systemu', delay: 240 },
    { text: 'System update - ok (system aktualny)', delay: 380 },
    { text: 'Sprawdzanie tokenu autoryzacyjnego', delay: 320 },
    { text: 'Token autoryzacyjny zgodny', delay: 360 },
    { text: 'Pobieranie danych pracowników', delay: 340 },
    { text: 'Pobieranie danych kontrahentów', delay: 340 },
    { text: 'Pobieranie słowników CAD', delay: 340 },
    { text: 'Pobieranie danych o flocie', delay: 360 },
];

export const SystemBootLoader = ({
                                     isDataReady,
                                     hasError = false,
                                     onRetry,
                                     onComplete,
                                     logoSrc = g6logo,
                                     minDurationMs = import.meta.env.DEV ? 600 : 4800,
                                 }: SystemBootLoaderProps) => {
    const [step, setStep] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [showLogo, setShowLogo] = useState(false);
    const [isExiting, setIsExiting] = useState(false);

    const startRef = useRef<number | null>(null);
    const exitStartedRef = useRef(false);
    const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
    const onCompleteRef = useRef(onComplete);

    const isSequenceDone = step >= BOOT_SEQUENCE.length;

    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    useEffect(() => {
        startRef.current = performance.now();
        const timers = timersRef.current;
        return () => timers.forEach(clearTimeout);
    }, []);

    // Kolejne logi; przy błędzie sekwencja się zatrzymuje i wznawia po ponowieniu
    useEffect(() => {
        if (hasError || step >= BOOT_SEQUENCE.length) return;
        const t = setTimeout(() => setStep(s => s + 1), BOOT_SEQUENCE[step].delay);
        return () => clearTimeout(t);
    }, [step, hasError]);

    // Zejście: sekwencja zakończona + dane gotowe + upłynął minDurationMs
    useEffect(() => {
        if (!isSequenceDone || hasError || !isDataReady || exitStartedRef.current) return;

        const elapsed = performance.now() - (startRef.current ?? performance.now());
        const remaining = Math.max(0, minDurationMs - elapsed);

        const readyTimer = setTimeout(() => {
            exitStartedRef.current = true;
            setIsReady(true);
            timersRef.current.push(
                setTimeout(() => setShowLogo(true), 350),
                setTimeout(() => setIsExiting(true), 1850),
                setTimeout(() => onCompleteRef.current(), 2350)
            );
        }, remaining);

        return () => clearTimeout(readyTimer);
    }, [isSequenceDone, hasError, isDataReady, minDurationMs]);

    const progress = showLogo ? 100 : Math.min((step / BOOT_SEQUENCE.length) * 90, 90);

    return (
        <Transition
            show={!isExiting}
            leave="transition-opacity duration-500 ease-out"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
        >
            <div className="fixed inset-0 z-[100] flex select-none flex-col justify-between bg-gray-950 p-6 font-mono text-sm text-gray-300 sm:p-10">
                {/* Statyczny scanline - bez animacji, zero kosztu GPU */}
                <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.035)_0px,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_3px)]" />

                <div className="relative flex max-w-xl flex-col space-y-1.5">
                    {BOOT_SEQUENCE.slice(0, step).map(({ text }) => (
                        <div key={text} className="flex items-start gap-2">
                            <span className="text-orange-600">{'>'}</span>
                            <span>{text}</span>
                        </div>
                    ))}

                    {isReady && (
                        <div className="flex items-start gap-2 text-orange-400">
                            <span className="text-orange-600">{'>'}</span>
                            <span>System gotowy. Uruchamianie interfejsu...</span>
                        </div>
                    )}

                    {!showLogo && !hasError && (
                        <div className="flex items-center gap-2">
                            <span className="text-orange-600">{'>'}</span>
                            <span className="h-4 w-2 animate-pulse bg-orange-500" />
                        </div>
                    )}

                    {isSequenceDone && !isDataReady && !hasError && (
                        <div className="mt-2 animate-pulse text-amber-400">
                            [WAIT] Oczekiwanie na komplet danych z API...
                        </div>
                    )}

                    {hasError && (
                        <div className="mt-3 space-y-2 text-red-400">
                            <div>[ERR] Nie udało się pobrać części danych startowych.</div>
                            <div className="flex gap-3 font-sans text-xs">
                                {onRetry && (
                                    <button
                                        type="button"
                                        onClick={onRetry}
                                        className="rounded-lg bg-red-700 px-3 py-1.5 font-bold text-white transition-colors hover:bg-red-600"
                                    >
                                        Ponów próbę
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => onComplete()}
                                    className="rounded-lg bg-gray-700 px-3 py-1.5 text-gray-300 transition-colors hover:bg-gray-600"
                                >
                                    Wejdź mimo błędu
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <Transition
                        show={showLogo}
                        enter="transition duration-700 ease-out"
                        enterFrom="opacity-0 scale-90"
                        enterTo="opacity-100 scale-100"
                    >
                        <div className="relative flex flex-col items-center gap-4">
                            <div className="absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(circle,rgba(234,88,12,0.22)_0%,transparent_70%)]" />
                            <img src={logoSrc} alt="Gruppe Sechs" className="relative h-24 w-auto" />
                            <span className="relative text-xs uppercase tracking-[0.3em] text-gray-400">
                                Access Granted
                            </span>
                        </div>
                    </Transition>
                </div>

                <div className="relative w-full max-w-xs space-y-2">
                    <div className="h-0.5 w-full overflow-hidden bg-gray-800">
                        <div
                            className={`h-full transition-all duration-300 ease-out ${hasError ? 'bg-red-500' : 'bg-orange-500'}`}
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-[10px] uppercase tracking-widest text-gray-500">
                        <span>G6.SYS.BOOT</span>
                        <span className={hasError ? 'text-red-400' : isDataReady ? 'text-emerald-400' : ''}>
                            {hasError ? 'SYNC: ERR' : isDataReady ? 'SYNC: OK' : 'SYNC: PENDING'}
                        </span>
                    </div>
                </div>
            </div>
        </Transition>
    );
};