import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { useColors } from '../../hooks/useColors';
import { apiRequest } from '../../utils/api';
import { INPUT_CLASS } from '../../utils/styles';
import type { AuthorizedPerson, BusinessDetail } from '../../types/business';

interface Props {
    business?: BusinessDetail;
    onClose: () => void;
    onSaved: (id: string) => void;
}

export const BusinessFormModal = ({ business, onClose, onSaved }: Props) => {
    const isEdit = Boolean(business);
    const { colors } = useColors();
    const [name, setName] = useState(business?.name ?? '');
    const [address, setAddress] = useState(business?.address ?? '');
    const [ownerName, setOwnerName] = useState(business?.ownerName ?? '');
    const [ownerPhone, setOwnerPhone] = useState(business?.ownerPhone ?? '');
    const [persons, setPersons] = useState<AuthorizedPerson[]>(business?.authorizedPersons.map(p => ({ ...p })) ?? []);
    const [threatId, setThreatId] = useState(business?.threatLevel?._id ?? '');
    const [saving, setSaving] = useState(false);

    const isValid =
        name.trim() !== '' && address.trim() !== '' && ownerName.trim() !== '' && persons.every(p => p.name.trim() !== '');

    const updatePerson = (index: number, patch: Partial<AuthorizedPerson>) =>
        setPersons(prev => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));

    const selectedColor = colors.find(c => c._id === threatId);

    const handleSubmit = async () => {
        if (!isValid || saving) return;
        setSaving(true);
        const { ok, data } = await apiRequest<{ _id: string; message?: string }>(
            isEdit ? `/businesses/${business!._id}` : '/businesses',
            {
                method: isEdit ? 'PUT' : 'POST',
                body: {
                    name,
                    address,
                    ownerName,
                    ownerPhone,
                    authorizedPersons: persons,
                    ...(isEdit ? { threatLevel: threatId || null } : {}),
                },
            }
        );
        setSaving(false);

        if (!ok || !data) {
            toast.error(data?.message ?? 'Błąd podczas zapisywania biznesu');
            return;
        }
        toast.success(isEdit ? 'Biznes został zaktualizowany' : 'Biznes został dodany');
        onSaved(data._id);
    };

    return (
        <Modal title={isEdit ? 'Edycja biznesu' : 'Nowy biznes'} onClose={onClose} busy={saving} wide>
            <div className="flex flex-col gap-4">
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Nazwa biznesu</label>
                    <input value={name} onChange={e => setName(e.target.value)} maxLength={100} autoFocus className={INPUT_CLASS} />
                </div>
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Adres</label>
                    <input value={address} onChange={e => setAddress(e.target.value)} maxLength={200} className={INPUT_CLASS} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Właściciel (imię i nazwisko)</label>
                        <input value={ownerName} onChange={e => setOwnerName(e.target.value)} maxLength={100} className={INPUT_CLASS} />
                    </div>
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Telefon właściciela</label>
                        <input value={ownerPhone} onChange={e => setOwnerPhone(e.target.value)} maxLength={30} className={INPUT_CLASS} />
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-gray-300 text-sm">Osoby upoważnione</label>
                        <button
                            onClick={() => setPersons(prev => [...prev, { name: '', phone: '' }])}
                            disabled={persons.length >= 20}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                        >
                            <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                            Dodaj osobę
                        </button>
                    </div>
                    {persons.length === 0 ? (
                        <p className="text-gray-500 text-xs italic">Brak osób upoważnionych</p>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {persons.map((person, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <div className="min-w-0 flex-1">
                                        <input
                                            value={person.name}
                                            onChange={e => updatePerson(index, { name: e.target.value })}
                                            maxLength={100}
                                            placeholder="Imię i nazwisko"
                                            className={INPUT_CLASS}
                                        />
                                    </div>
                                    <div className="w-24 shrink-0">
                                        <input
                                            value={person.phone}
                                            onChange={e => updatePerson(index, { phone: e.target.value })}
                                            maxLength={30}
                                            placeholder="Telefon"
                                            className={`${INPUT_CLASS} px-3`}
                                        />
                                    </div>
                                    <button
                                        onClick={() => setPersons(prev => prev.filter((_, i) => i !== index))}
                                        className="shrink-0 px-2 text-gray-400 hover:text-red-400 transition-colors"
                                        aria-label="Usuń osobę"
                                    >
                                        <FontAwesomeIcon icon={faTrash} className="text-xs" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {isEdit && (
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Poziom zagrożenia</label>
                        <div className="flex items-center gap-2">
                            <span
                                className="h-8 w-8 shrink-0 rounded border border-gray-600"
                                style={{ backgroundColor: selectedColor?.hex ?? 'transparent' }}
                            />
                            <select value={threatId} onChange={e => setThreatId(e.target.value)} className={INPUT_CLASS}>
                                <option value="">Nie ustalono</option>
                                {colors.map(c => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.hex})
                                    </option>
                                ))}
                            </select>
                        </div>
                        {colors.length === 0 && (
                            <p className="text-gray-500 text-xs mt-1">Dodaj kolory w Ustawieniach panelu, aby ustawić poziom zagrożenia.</p>
                        )}
                    </div>
                )}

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
                        {saving ? 'Zapisywanie...' : 'Zapisz'}
                    </button>
                </div>
            </div>
        </Modal>
    );
};