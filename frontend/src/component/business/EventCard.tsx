import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot, faTrash, faUsers } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'sonner';
import { apiRequest } from '../../utils/api';
import { formatDateTime } from '../../utils/format';
import type { BusinessEvent } from '../../types/business';

interface Props {
    event: BusinessEvent;
    showBusiness?: boolean;
    canManage?: boolean;
    onChanged: () => void;
}

const STATUS = {
    upcoming: { label: 'Nadchodząca', className: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
    ongoing: { label: 'Trwa', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    finished: { label: 'Zakończona', className: 'bg-gray-500/10 text-gray-400 border-gray-500/30' },
} as const;

export const EventCard = ({ event, showBusiness = false, canManage = false, onChanged }: Props) => {
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const status = STATUS[event.status];
    const finished = event.status === 'finished';
    const location = event.location || event.business?.address || '';

    const call = async (path: string, method: string, successMessage: string) => {
        setBusy(true);
        const { ok, data } = await apiRequest<{ message?: string }>(path, { method });
        setBusy(false);
        if (!ok) {
            toast.error(data?.message ?? 'Błąd serwera');
            return;
        }
        toast.success(successMessage);
        setConfirmDelete(false);
        onChanged();
    };

    const toggleAttendance = () =>
        call(
            `/events/${event._id}/attend`,
            event.isAttending ? 'DELETE' : 'POST',
            event.isAttending ? 'Wypisano z listy obecności' : 'Zapisano na listę obecności'
        );

    return (
        <div className={`rounded-lg px-4 py-3 ${finished ? 'bg-gray-900/40 opacity-70' : 'bg-gray-900/70'}`}>
            <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${status.className}`}>{status.label}</span>
                <span className="text-sm font-semibold text-white">{event.name}</span>
                {showBusiness && event.business && (
                    <Link to={`/businesses/${event.business._id}`} className="text-xs text-red-400 hover:text-red-300">
                        {event.business.name}
                    </Link>
                )}
            </div>

            <div className="mt-2 flex flex-col gap-1 text-xs text-gray-400">
                <span>
                    {formatDateTime(event.startsAt)} – {formatDateTime(event.endsAt)}
                </span>
                {location && (
                    <span className="flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faLocationDot} className="w-3" />
                        {location}
                    </span>
                )}
                <span className="flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faUsers} className="w-3" />
                    Personel: {event.attendees.length} / {event.requiredStaff}
                </span>
            </div>

            {event.attendees.length > 0 && (
                <p className="mt-2 text-[11px] text-gray-500">Lista obecności: {event.attendees.map(a => a.name).join(', ')}</p>
            )}

            {!finished && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                        onClick={toggleAttendance}
                        disabled={busy}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                            event.isAttending
                                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                : 'bg-emerald-700 text-white hover:bg-emerald-600'
                        }`}
                    >
                        {event.isAttending ? 'Wypisz się' : 'Zapisz się'}
                    </button>

                    {canManage &&
                        (confirmDelete ? (
                            <div className="ml-auto flex items-center gap-2 text-xs">
                                <span className="text-gray-400">Usunąć obstawę?</span>
                                <button
                                    onClick={() => call(`/events/${event._id}`, 'DELETE', 'Obstawa została usunięta')}
                                    disabled={busy}
                                    className="rounded bg-red-700 px-2 py-1 text-white hover:bg-red-600"
                                >
                                    Tak
                                </button>
                                <button
                                    onClick={() => setConfirmDelete(false)}
                                    className="rounded bg-gray-700 px-2 py-1 text-gray-300 hover:bg-gray-600"
                                >
                                    Nie
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setConfirmDelete(true)}
                                className="ml-auto text-gray-400 hover:text-red-400 transition-colors"
                                aria-label="Usuń obstawę"
                            >
                                <FontAwesomeIcon icon={faTrash} />
                            </button>
                        ))}
                </div>
            )}
        </div>
    );
};