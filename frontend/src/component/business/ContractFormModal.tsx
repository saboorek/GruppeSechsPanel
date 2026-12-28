import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { apiRequest } from '../../utils/api';
import { INPUT_CLASS } from '../../utils/styles';

interface Props {
    businessId: string;
    onClose: () => void;
    onSaved: () => void;
}

export const ContractFormModal = ({ businessId, onClose, onSaved }: Props) => {
    const [signedAt, setSignedAt] = useState(() => new Date().toISOString().slice(0, 10));
    const [endsAt, setEndsAt] = useState('');
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);

    const isValid = signedAt !== '' && endsAt !== '' && endsAt > signedAt;

    const handleSubmit = async () => {
        if (!isValid || saving) return;
        setSaving(true);
        const { ok, data } = await apiRequest<{ message?: string }>(`/businesses/${businessId}/contracts`, {
            method: 'POST',
            body: { signedAt, endsAt, description },
        });
        setSaving(false);

        if (!ok) {
            toast.error(data?.message ?? 'Błąd podczas dodawania umowy');
            return;
        }
        toast.success('Umowa została dodana');
        onSaved();
    };

    return (
        <Modal title="Nowa umowa" onClose={onClose} busy={saving}>
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Data podpisania</label>
                        <input type="date" value={signedAt} onChange={e => setSignedAt(e.target.value)} className={INPUT_CLASS} />
                    </div>
                    <div>
                        <label className="text-gray-300 text-sm mb-1 block">Obowiązuje do</label>
                        <input type="date" value={endsAt} min={signedAt} onChange={e => setEndsAt(e.target.value)} className={INPUT_CLASS} />
                    </div>
                </div>
                {endsAt !== '' && endsAt <= signedAt && (
                    <p className="text-red-400 text-xs -mt-2">Data zakończenia musi być późniejsza niż data podpisania.</p>
                )}
                <div>
                    <label className="text-gray-300 text-sm mb-1 block">Opis (opcjonalnie)</label>
                    <textarea
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        maxLength={500}
                        rows={3}
                        className={`${INPUT_CLASS} resize-none`}
                    />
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
                        {saving ? 'Zapisywanie...' : 'Dodaj umowę'}
                    </button>
                </div>
            </div>
        </Modal>
    );
};