import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import config from '../../utils/config';
import { PageHeader } from '../../component/ui/PageHeader';
import { FilterButtons } from '../../component/ui/FilterButtons';

type Category = 'all' | 'characters' | 'roles' | 'businesses' | 'system';
type Level = 'info' | 'warn' | 'error';

interface LogEntry {
    _id: string;
    category: Exclude<Category, 'all'>;
    level: Level;
    action: string;
    message: string;
    actorName?: string | null;
    actorDiscordId?: string | null;
    createdAt: string;
}

const categoryOptions: { value: Category; label: string }[] = [
    { value: 'all', label: 'Wszystkie' },
    { value: 'characters', label: 'Postacie' },
    { value: 'roles', label: 'Role' },
    { value: 'businesses', label: 'Biznesy' },
    { value: 'system', label: 'System' },
];

const categoryLabels: Record<Exclude<Category, 'all'>, string> = {
    characters: 'Postacie', roles: 'Role', businesses: 'Biznesy', system: 'System',
};

const levelStyles: Record<Level, string> = {
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    warn: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    error: 'bg-red-500/10 text-red-400 border-red-500/20',
};

export const LogsPage = () => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [category, setCategory] = useState<Category>('all');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 300);
        return () => clearTimeout(t);
    }, [search]);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({ page: String(page), limit: '25' });
        if (category !== 'all') params.set('category', category);
        if (debouncedSearch) params.set('search', debouncedSearch);

        setLoading(true);
        fetch(`${config.URL}/logs?${params}`, { credentials: 'include', signal: controller.signal })
            .then(async res => {
                if (!res.ok) throw new Error();
                const data = await res.json();
                setLogs(data.logs);
                setPages(data.pages);
                setTotal(data.total);
            })
            .catch(err => {
                if (err.name !== 'AbortError') toast.error('Nie można załadować logów');
            })
            .finally(() => setLoading(false));

        return () => controller.abort();
    }, [category, debouncedSearch, page]);

    return (
        <div>
            <PageHeader title="Logi" />

            <div className="flex flex-wrap items-center gap-3 mb-4">
                <FilterButtons
                    options={categoryOptions}
                    value={category}
                    onChange={val => { setCategory(val); setPage(1); }}
                />
                <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Szukaj w logach..."
                    className="bg-gray-900 text-white text-sm px-3 py-2 rounded-lg border border-gray-700 focus:outline-none focus:border-red-700 flex-1 min-w-48"
                />
                <span className="text-xs text-gray-400">Razem: {total}</span>
            </div>

            <div className="bg-gray-800 rounded-lg shadow-lg overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-300">
                    <thead className="text-xs uppercase text-gray-400 bg-gray-900/60">
                    <tr>
                        <th className="px-4 py-3">Czas</th>
                        <th className="px-4 py-3">Kategoria</th>
                        <th className="px-4 py-3">Poziom</th>
                        <th className="px-4 py-3">Użytkownik</th>
                        <th className="px-4 py-3">Opis</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loading ? (
                        <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400 italic">Ładowanie...</td></tr>
                    ) : logs.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400 italic">Brak logów</td></tr>
                    ) : logs.map(log => (
                        <tr key={log._id} className="border-t border-gray-700/50 hover:bg-gray-700/20">
                            <td className="px-4 py-2 whitespace-nowrap font-mono text-xs text-gray-400">
                                {new Date(log.createdAt).toLocaleString('pl-PL')}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">{categoryLabels[log.category] ?? log.category}</td>
                            <td className="px-4 py-2">
                                    <span className={`border px-2 py-0.5 rounded text-xs font-semibold ${levelStyles[log.level]}`}>
                                        {log.level}
                                    </span>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">{log.actorName ?? '—'}</td>
                            <td className="px-4 py-2">{log.message}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-center gap-3 mt-4 text-sm text-gray-300">
                <button
                    disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 disabled:opacity-40 hover:text-white"
                >
                    ‹ Poprzednia
                </button>
                <span>{page} / {pages}</span>
                <button
                    disabled={page >= pages}
                    onClick={() => setPage(p => p + 1)}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 disabled:opacity-40 hover:text-white"
                >
                    Następna ›
                </button>
            </div>
        </div>
    );
};