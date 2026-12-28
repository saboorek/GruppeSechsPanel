import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowLeft,
    faPen,
    faFileSignature,
    faShieldHalved,
    faMapLocationDot,
    faTrash,
    faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { toast } from 'sonner';
import { Modal } from '../../component/ui/Modal';
import { BusinessFormModal } from '../../component/business/BusinessFormModal';
import { ContractFormModal } from '../../component/business/ContractFormModal';
import { EventFormModal } from '../../component/business/EventFormModal';
import { EventCard } from '../../component/business/EventCard';
import { usePermission } from '../../hooks/usePermission';
import { apiRequest } from '../../utils/api';
import { formatDate, formatDateTime } from '../../utils/format';
import { INPUT_CLASS } from '../../utils/styles';
import type { BusinessDetail, ContractStatus } from '../../types/business';

const CONTRACT_STATUS: Record<ContractStatus, { label: string; className: string }> = {
    active: { label: 'Aktualna', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    pending: { label: 'Oczekująca', className: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
    expired: { label: 'Wygasła', className: 'bg-gray-500/10 text-gray-400 border-gray-500/30' },
    terminated: { label: 'Rozwiązana', className: 'bg-red-500/10 text-red-400 border-red-500/30' },
};

const Box = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="bg-gray-800 rounded-lg shadow-lg p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400 mb-4">{title}</h2>
        {children}
    </section>
);

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
    <div>
        <dt className="text-xs text-gray-500">{label}</dt>
        <dd className="text-sm text-white">{children}</dd>
    </div>
);

export const BusinessDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const canManage = usePermission('canManageBusinesses');
    const canView = usePermission('hasBusinessAccess');
    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [personsOpen, setPersonsOpen] = useState(false);
    const [contractOpen, setContractOpen] = useState(false);
    const [eventOpen, setEventOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [pendingContract, setPendingContract] = useState<{ id: string; action: 'terminate' | 'delete' } | null>(null);
    const [noteText, setNoteText] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        const { ok, data } = await apiRequest<BusinessDetail>(`/businesses/${id}`);
        if (ok && data) {
            setBusiness(data);
            setFailed(false);
        } else {
            setFailed(true);
        }
        setLoading(false);
    }, [id]);

    useEffect(() => {
        void load();
    }, [load]);

    const run = async (path: string, method: string, successMessage: string, body?: unknown) => {
        setBusy(true);
        const { ok, data } = await apiRequest<{ message?: string }>(path, { method, body });
        setBusy(false);
        if (!ok) {
            toast.error(data?.message ?? 'Błąd serwera');
            return false;
        }
        toast.success(successMessage);
        return true;
    };

    const addNote = async () => {
        const content = noteText.trim();
        if (!content || busy) return;
        if (await run(`/businesses/${id}/notes`, 'POST', 'Notatka została dodana', { content })) {
            setNoteText('');
            await load();
        }
    };

    const deleteNote = async (noteId: string) => {
        if (await run(`/businesses/${id}/notes/${noteId}`, 'DELETE', 'Notatka została usunięta')) await load();
    };

    const handleContractAction = async () => {
        if (!pendingContract) return;
        const { id: contractId, action } = pendingContract;
        const ok =
            action === 'terminate'
                ? await run(`/businesses/${id}/contracts/${contractId}/terminate`, 'PATCH', 'Umowa została rozwiązana')
                : await run(`/businesses/${id}/contracts/${contractId}`, 'DELETE', 'Umowa została usunięta');
        setPendingContract(null);
        if (ok) await load();
    };

    const deleteBusiness = async () => {
        if (await run(`/businesses/${id}`, 'DELETE', 'Biznes został usunięty')) navigate('/sfs/businesses');
    };

    if (loading) return <p className="text-gray-400 italic">Ładowanie...</p>;

    if (failed || !business) {
        return (
            <div className="text-gray-400">
                <p className="mb-3">Nie znaleziono biznesu lub brak uprawnień.</p>
                <Link to="/sfs/businesses" className="text-red-400 hover:text-red-300 text-sm">
                    ← Wróć do listy biznesów
                </Link>
            </div>
        );
    }

    return (
        <div>
            <div className="mb-6">
                <Link
                    to="/sfs/businesses"
                    className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors mb-2"
                >
                    <FontAwesomeIcon icon={faArrowLeft} />
                    Biznesy
                </Link>
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-white">{business.name}</h1>
                    <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                            business.isProtectionActive
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                        }`}
                    >
                        Ochrona {business.isProtectionActive ? 'aktywna' : 'nieaktywna'}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                <div className="xl:col-span-2 flex flex-col gap-4">
                    <Box title="Dane o biznesie">
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Adres">{business.address}</Field>
                            <Field label="Właściciel">{business.ownerName}</Field>
                            <Field label="Telefon właściciela">{business.ownerPhone || '—'}</Field>
                            <Field label="Poziom zagrożenia">
                                {business.threatLevel ? (
                                    <span className="inline-flex items-center gap-2">
                                        <span
                                            className="h-3 w-3 rounded-full border border-gray-600"
                                            style={{ backgroundColor: business.threatLevel.hex }}
                                        />
                                        {business.threatLevel.name}
                                    </span>
                                ) : (
                                    <span className="text-gray-500">Nie ustalono</span>
                                )}
                            </Field>
                            <Field label="Data podpisania ostatniej umowy">{formatDate(business.lastContractSignedAt)}</Field>
                            <Field label="Umowa obowiązuje do">{formatDate(business.contractEndsAt)}</Field>
                            <Field label="Lokalizacja na mapie">
                                {business.mapLocation
                                    ? `${business.mapLocation.lat}, ${business.mapLocation.lng}`
                                    : <span className="text-gray-500">Brak</span>}
                            </Field>
                        </dl>

                        <div className="mt-5">
                            <button
                                onClick={() => setPersonsOpen(true)}
                                disabled={business.authorizedPersons.length === 0}
                                className="flex items-center gap-3 rounded-lg bg-gray-900/60 px-4 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:hover:bg-gray-900/60"
                            >
                                <FontAwesomeIcon icon={faUsers} className="w-4" />
                                Osoby upoważnione
                                <span className="rounded-full bg-gray-700 px-2 py-0.5 text-xs text-white">
                                    {business.authorizedPersons.length}
                                </span>
                            </button>
                        </div>
                    </Box>

                    <Box title="Umowy">
                        {business.contracts.length === 0 ? (
                            <p className="text-gray-500 text-sm italic">Brak umów</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {business.contracts.map(contract => {
                                    const status = CONTRACT_STATUS[contract.status];
                                    const pending = pendingContract?.id === contract._id ? pendingContract.action : null;
                                    return (
                                        <li
                                            key={contract._id}
                                            className={`rounded-lg px-4 py-3 ${
                                                contract.status === 'active'
                                                    ? 'bg-gray-900 ring-1 ring-emerald-700/60'
                                                    : 'bg-gray-900/50'
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center gap-3">
                                                <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${status.className}`}>
                                                    {status.label}
                                                </span>
                                                <span className="text-sm text-white">
                                                    {formatDate(contract.signedAt)} – {formatDate(contract.endsAt)}
                                                </span>
                                                {contract.terminatedAt && (
                                                    <span className="text-xs text-red-400">
                                                        rozwiązana {formatDate(contract.terminatedAt)}
                                                    </span>
                                                )}
                                                {canManage && (
                                                    <div className="ml-auto flex items-center gap-2 text-xs">
                                                        {pending ? (
                                                            <>
                                                                <span className="text-gray-400">
                                                                    {pending === 'terminate' ? 'Rozwiązać umowę?' : 'Usunąć umowę?'}
                                                                </span>
                                                                <button
                                                                    onClick={handleContractAction}
                                                                    disabled={busy}
                                                                    className="rounded bg-red-700 px-2 py-1 text-white hover:bg-red-600"
                                                                >
                                                                    Tak
                                                                </button>
                                                                <button
                                                                    onClick={() => setPendingContract(null)}
                                                                    className="rounded bg-gray-700 px-2 py-1 text-gray-300 hover:bg-gray-600"
                                                                >
                                                                    Nie
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {contract.status === 'active' && (
                                                                    <button
                                                                        onClick={() => setPendingContract({ id: contract._id, action: 'terminate' })}
                                                                        className="text-gray-400 hover:text-amber-400 transition-colors"
                                                                    >
                                                                        Rozwiąż
                                                                    </button>
                                                                )}
                                                                <button
                                                                    onClick={() => setPendingContract({ id: contract._id, action: 'delete' })}
                                                                    className="text-gray-400 hover:text-red-400 transition-colors"
                                                                    aria-label="Usuń umowę"
                                                                >
                                                                    <FontAwesomeIcon icon={faTrash} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            {contract.description && (
                                                <p className="mt-2 text-xs text-gray-400 whitespace-pre-wrap">{contract.description}</p>
                                            )}
                                            {contract.createdBy && (
                                                <p className="mt-1 text-[10px] text-gray-600">Dodana przez: {contract.createdBy}</p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Box>

                    <Box title="Obstawy / Eventy">
                        {business.events.length === 0 ? (
                            <p className="text-gray-500 text-sm italic">Brak zleceń na obstawę</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {business.events.map(event => (
                                    <EventCard key={event._id} event={event} canManage={canManage} onChanged={load} />
                                ))}
                            </div>
                        )}
                    </Box>
                </div>

                <div className="flex flex-col gap-4">
                    {canManage && (
                        <Box title="Panel akcji">
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => setEditOpen(true)}
                                    className="flex items-center gap-3 rounded-lg bg-gray-700 hover:bg-gray-600 px-4 py-2 text-sm text-white transition-colors"
                                >
                                    <FontAwesomeIcon icon={faPen} className="w-4" />
                                    Edytuj dane biznesu
                                </button>
                                <button
                                    onClick={() => setContractOpen(true)}
                                    className="flex items-center gap-3 rounded-lg bg-gray-700 hover:bg-gray-600 px-4 py-2 text-sm text-white transition-colors"
                                >
                                    <FontAwesomeIcon icon={faFileSignature} className="w-4" />
                                    Dodaj umowę
                                </button>
                                <button
                                    onClick={() => setEventOpen(true)}
                                    className="flex items-center gap-3 rounded-lg bg-gray-700 hover:bg-gray-600 px-4 py-2 text-sm text-white transition-colors"
                                >
                                    <FontAwesomeIcon icon={faShieldHalved} className="w-4" />
                                    Dodaj obstawę
                                </button>
                                {!business.mapLocation && (
                                    <button
                                        disabled
                                        title="Dostępne po dodaniu mapy interaktywnej"
                                        className="flex items-center gap-3 rounded-lg bg-gray-700 px-4 py-2 text-sm text-white opacity-40 cursor-not-allowed"
                                    >
                                        <FontAwesomeIcon icon={faMapLocationDot} className="w-4" />
                                        Dodaj lokalizację na mapie (wkrótce)
                                    </button>
                                )}

                                {confirmDelete ? (
                                    <div className="rounded-lg border border-red-900 bg-red-950/40 p-3">
                                        <p className="text-xs text-red-300 mb-2">
                                            Usunąć biznes razem ze wszystkimi umowami, obstawami i notatkami? Tej operacji nie można cofnąć.
                                        </p>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={deleteBusiness}
                                                disabled={busy}
                                                className="flex-1 rounded bg-red-700 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                                            >
                                                Usuń
                                            </button>
                                            <button
                                                onClick={() => setConfirmDelete(false)}
                                                className="flex-1 rounded bg-gray-700 py-1.5 text-xs text-gray-300 hover:bg-gray-600"
                                            >
                                                Anuluj
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setConfirmDelete(true)}
                                        className="flex items-center gap-3 rounded-lg border border-red-900/60 px-4 py-2 text-sm text-red-400 hover:bg-red-950/40 transition-colors"
                                    >
                                        <FontAwesomeIcon icon={faTrash} className="w-4" />
                                        Usuń biznes
                                    </button>
                                )}
                            </div>
                        </Box>
                    )}

                    <Box title="Notatki wewnętrzne">
                        {canView && (
                            <div className="mb-4 flex flex-col gap-2">
                                <textarea
                                    value={noteText}
                                    onChange={e => setNoteText(e.target.value)}
                                    maxLength={2000}
                                    rows={3}
                                    placeholder="Dodaj notatkę widoczną tylko dla pracowników..."
                                    className={`${INPUT_CLASS} resize-none`}
                                />
                                <button
                                    onClick={addNote}
                                    disabled={busy || noteText.trim() === ''}
                                    className="self-end rounded-lg bg-red-700 hover:bg-red-600 px-4 py-1.5 text-sm font-bold text-white transition-colors disabled:opacity-50"
                                >
                                    Dodaj notatkę
                                </button>
                            </div>
                        )}
                        {business.notes.length === 0 ? (
                            <p className="text-gray-500 text-sm italic">Brak notatek</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {business.notes.map(note => (
                                    <li key={note._id} className="rounded-lg bg-gray-900/60 px-3 py-2">
                                        <p className="text-sm text-gray-200 whitespace-pre-wrap break-words">{note.content}</p>
                                        <div className="mt-1 flex items-center justify-between text-[10px] text-gray-500">
                                            <span>
                                                {note.author} · {formatDateTime(note.createdAt)}
                                            </span>
                                            {canManage && (
                                                <button
                                                    onClick={() => deleteNote(note._id)}
                                                    disabled={busy}
                                                    className="hover:text-red-400 transition-colors"
                                                    aria-label="Usuń notatkę"
                                                >
                                                    <FontAwesomeIcon icon={faTrash} />
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Box>
                </div>
            </div>

            {personsOpen && (
                <Modal
                    title={`Osoby upoważnione (${business.authorizedPersons.length})`}
                    onClose={() => setPersonsOpen(false)}
                >
                    <table className="w-full text-sm text-left text-gray-300">
                        <thead className="text-xs uppercase text-gray-500 bg-gray-800">
                        <tr>
                            <th className="px-3 py-2">Imię i nazwisko</th>
                            <th className="px-3 py-2">Telefon</th>
                        </tr>
                        </thead>
                        <tbody>
                        {business.authorizedPersons.map((p, i) => (
                            <tr key={i} className="border-t border-gray-700/50">
                                <td className="px-3 py-2 text-white">{p.name}</td>
                                <td className="px-3 py-2">{p.phone || '—'}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </Modal>
            )}
            {editOpen && (
                <BusinessFormModal
                    business={business}
                    onClose={() => setEditOpen(false)}
                    onSaved={() => {
                        setEditOpen(false);
                        void load();
                    }}
                />
            )}
            {contractOpen && (
                <ContractFormModal
                    businessId={business._id}
                    onClose={() => setContractOpen(false)}
                    onSaved={() => {
                        setContractOpen(false);
                        void load();
                    }}
                />
            )}
            {eventOpen && (
                <EventFormModal
                    businessId={business._id}
                    businessAddress={business.address}
                    onClose={() => setEventOpen(false)}
                    onSaved={() => {
                        setEventOpen(false);
                        void load();
                    }}
                />
            )}
        </div>
    );
};