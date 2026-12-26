import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { SystemBootLoader } from '../ui/SystemBootLoader';
import { useBootData } from '../../hooks/useBootData';
import { useCharacter } from '../../context/CharacterContext';
import { isBooted, markBooted } from '../../utils/bootSession';

export const BootGate = ({ userId, children }: { userId: string; children: ReactNode }) => {
    const [booted, setBooted] = useState(() => isBooted(userId));
    const { isDataReady, hasError, retry } = useBootData(!booted);
    const { loading: characterLoading } = useCharacter();

    const handleComplete = useCallback(() => {
        markBooted(userId);
        setBooted(true);
    }, [userId]);

    return (
        <>
            {children}
            {!booted && (
                <SystemBootLoader
                    isDataReady={isDataReady && !characterLoading}
                    hasError={hasError}
                    onRetry={retry}
                    onComplete={handleComplete}
                />
            )}
        </>
    );
};