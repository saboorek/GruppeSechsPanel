import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import config from '../utils/config';

export interface ColorEntry {
    _id: string;
    name: string;
    hex: string;
}

export const useColors = () => {
    const [colors, setColors] = useState<ColorEntry[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        try {
            const res = await fetch(`${config.URL}/colors`, { credentials: 'include' });
            if (!res.ok) throw new Error();
            setColors(await res.json());
        } catch {
            toast.error('Nie można załadować listy kolorów');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    return { colors, loading, refresh };
};