import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../component/ui/PageHeader';
import { SearchInput } from '../../component/ui/SearchInput';
import { FilterButtons } from '../../component/ui/FilterButtons';
import { Pagination } from '../../component/ui/Pagination';
import { BusinessFormModal } from '../../component/business/BusinessFormModal';
import { usePermission } from '../../hooks/usePermission';
import { apiRequest } from '../../utils/api';
import { formatDate } from '../../utils/format';
import type { BusinessSummary } from '../../types/business';

type ProtectionFilter = 'all' | 'active' | 'inactive';

const PAGE_SIZE = 15;

const filterOptions: { value: ProtectionFilter; label: string }[] = [
    { value: 'all', label: 'Wszystkie' },
    { value: 'active', label: 'Ochrona aktywna' },
    { value: 'inactive', label: 'Ochrona nieaktywna' },
];

export const BusinessesPage = () => {
    const navigate = useNavigate();
    const canManage = usePermission('canManageBusinesses');
    const [businesses, setBusinesses] = useState<BusinessSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<ProtectionFilter>('all');
    const [page, setPage] = useState(1);
    const [createOpen, setCreateOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        apiRequest<BusinessSummary[]>('/businesses').then(({ ok, data }) => {
            if (cancelled) return;
            if (ok && data) setBusinesses(data);
            else toast.error('Nie można załadować listy biznesów');
            setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return businesses.filter(b => {
            if (filter === 'active' && !b.isProtectionActive) return false;
            if (filter === 'inactive' && b.isProtectionActive) return false;
            if (!q) return true;
            return [b.name, b.address, b.ownerName].some(v => v.toLowerCase().includes(q));
        });
    }, [businesses, search, filter]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    return (
        <div>
            <PageHeader
                title="Biznesy"
                actionLabel="Dodaj biznes"
                onAction={() => setCreateOpen(true)}
                showAction={canManage}
            />

            <div className="flex flex-wrap items-center gap-3 mb-4">
                <SearchInput
                    value={search}
                    onChange={val => {
                        setSearch(val);
                        setPage(1);
                    }}
                    placeholder="Szukaj po nazwie, adresie lub właścicielu..."
                />
                <FilterButtons
                    options={filterOptions}
                    value={filter}
                    onChange={val => {
                        setFilter(val);
                        setPage(1);
                    }}
                />
                <span className="text-xs text-gray-400">Razem: {filtered.length}</span>
            </div>

            <div className="bg-gray-800 rounded-lg shadow-lg overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-300">
                    <thead className="text-xs uppercase text-gray-400 bg-gray-900/60">
                    <tr>
                        <th className="px-4 py-3">Biznes</th>
                        <th className="px-4 py-3">Adres</th>
                        <th className="px-4 py-3">Właściciel</th>
                        <th className="px-4 py-3">Zagrożenie</th>
                        <th className="px-4 py-3">Ochrona</th>
                        <th className="px-4 py-3">Umowa do</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-gray-400 italic">Ładowanie...</td>
                        </tr>
                    ) : visible.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-gray-400 italic">Brak biznesów</td>
                        </tr>
                    ) : (
                        visible.map(b => (
                            <tr
                                key={b._id}
                                tabIndex={0}
                                onClick={() => navigate(`/businesses/${b._id}`)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') navigate(`/businesses/${b._id}`);
                                }}
                                className="border-t border-gray-700/50 hover:bg-gray-700/40 cursor-pointer transition-colors focus:outline-none focus:bg-gray-700/40"
                            >
                                <td className="px-4 py-3 font-semibold text-white">{b.name}</td>
                                <td className="px-4 py-3">{b.address}</td>
                                <td className="px-4 py-3">{b.ownerName}</td>
                                <td className="px-4 py-3">
                                    {b.threatLevel ? (
                                        <span className="inline-flex items-center gap-2">
                                                <span
                                                    className="h-3 w-3 rounded-full border border-gray-600"
                                                    style={{ backgroundColor: b.threatLevel.hex }}
                                                />
                                            {b.threatLevel.name}
                                            </span>
                                    ) : (
                                        <span className="text-gray-500">Nie ustalono</span>
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                        <span
                                            className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${
                                                b.isProtectionActive
                                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                                    : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                                            }`}
                                        >
                                            {b.isProtectionActive ? 'Aktywna' : 'Nieaktywna'}
                                        </span>
                                </td>
                                <td className="px-4 py-3">{formatDate(b.contractEndsAt)}</td>
                            </tr>
                        ))
                    )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    onPrev={() => setPage(currentPage - 1)}
                    onNext={() => setPage(currentPage + 1)}
                />
            )}

            {createOpen && (
                <BusinessFormModal
                    onClose={() => setCreateOpen(false)}
                    onSaved={id => navigate(`/businesses/${id}`)}
                />
            )}
        </div>
    );
};