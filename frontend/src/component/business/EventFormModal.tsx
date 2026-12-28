import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { apiRequest } from '../../utils/api';
import { INPUT_CLASS } from '../../utils/styles';

interface Props {
    businessId: string;
    businessAddress: string;
    onClose: () => void;
    onSaved: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

const DATE_INPUT = `${INPUT_CLASS} [color-scheme:dark]`;

export const EventFormModal = ({ businessId, businessAddress, onClose, onSaved }: Props) => {
    const [name, setName] = useState('');
    const [startsAt, setStartsAt] = useState(() => {
        const d = new Date();
        d.setHours(d.getHours() + 1, 0, 0, 0);
        return toLocalInput(d);
    });
    const [endsAt, setEndsAt] = useState('');
    const [requiredStaff, setRequiredStaff] = useState('2');
    const [location, setLocation] = useState('');
    const [saving, setSaving] = useState(false);

    const staff = Number(requiredStaff);
    const rangeInvalid = endsAt !== '' && endsAt <= startsAt;
    const isValid =
        name.trim() !== '' &&
        startsAt !== '' &&
        endsAt !== '' &&
        !rangeInvalid &&
        Number.isInteger(staff) &&
        staff >= 1 &&
        staff <= 500;

    const handleSubmit = async () => {
        if (!isValid || saving) return;
        setSaving(true);
        const { ok, data } = await apiRequest<{ message?: string }>('/events', {
            method: 'POST',
            body: {
                businessId,
                name,
                startsAt: new Date(startsAt).toISOString(),
                endsAt: new Date(endsAt).toISOString(),
                requiredStaff: staff,
                location,
            },
        });
        setSaving(false);

        if (!ok) {
            toast.error(data?.message ?? 'Błąd podczas dodawania obstawy');
            return;
        }
        toast.success('Obstawa została dodana');
        onSaved();
    };

    return (
        <Modal title="Nowa obstawa" onClose={onClose} busy={saving}>
            <div className="flex flex-col gap-4">
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Nazwa wydarzenia</label>
                    <input value={name} onChange={e => setName(e.target.value)} maxLength={120} autoFocus className={INPUT_CLASS} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Rozpoczęcie</label>
                        <input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} className={DATE_INPUT} />
                    </div>
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Zakończenie</label>
                        <input type="datetime-local" value={endsAt} min={startsAt} onChange={e => setEndsAt(e.target.value)} className={DATE_INPUT} />
                    </div>
                </div>
                {rangeInvalid && (
                    <p className="text-red-400 text-xs -mt-2">Zakończenie musi być późniejsze niż rozpoczęcie.</p>
                )}
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Wymagany personel</label>
                    <input
                        type="number"
                        min={1}
                        max={500}
                        value={requiredStaff}
                        onChange={e => setRequiredStaff(e.target.value)}
                        className={`${INPUT_CLASS} w-28`}
                    />
                </div>
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Lokalizacja (opcjonalnie)</label>
                    <input
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        maxLength={200}
                        placeholder={`Domyślnie: ${businessAddress}`}
                        className={INPUT_CLASS}
                    />
                    <p className="text-gray-500 text-xs mt-1">Uzupełnij tylko, jeśli inna niż adres biznesu.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={saving}
                        className="flex-1 py-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors text-sm"
                    >
                        Anuluj
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={saving || !isValid}
                        className="flex-1 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold transition-colors disabled:opacity-50 text-sm"
                    >
                        {saving ? 'Zapisywanie...' : 'Dodaj obstawę'}
                    </button>
                </div>
            </div>
        </Modal>
    );
};