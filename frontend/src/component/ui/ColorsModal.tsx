import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faPen, faTrash } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'sonner';
import config from '../../utils/config';
import { useColors } from '../../hooks/useColors';
import type { ColorEntry } from '../../hooks/useColors';
import { normalizeHex } from '../../utils/color';

const NAME_MAX_LENGTH = 40;

export const ColorsModal = ({ onClose }: { onClose: () => void }) => {
    const { colors, loading, refresh } = useColors();
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [hex, setHex] = useState('#');
    const [saving, setSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !saving) onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose, saving]);

    const normalizedHex = normalizeHex(hex);
    const isValid = name.trim().length > 0 && name.trim().length <= NAME_MAX_LENGTH && normalizedHex !== null;

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setHex('#');
    };

    const startEdit = (color: ColorEntry) => {
        setEditingId(color._id);
        setName(color.name);
        setHex(color.hex);
        setConfirmDeleteId(null);
    };

    const handleSubmit = async () => {
        if (!isValid || saving) return;
        setSaving(true);
        try {
            const res = await fetch(`${config.URL}/colors${editingId ? `/${editingId}` : ''}`, {
                method: editingId ? 'PUT' : 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.trim(), hex: normalizedHex }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                toast.error(data?.message ?? 'Błąd podczas zapisywania koloru');
                return;
            }
            toast.success(editingId ? 'Kolor został zaktualizowany' : 'Kolor został dodany');
            resetForm();
            await refresh();
        } catch {
            toast.error('Błąd serwera');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        setSaving(true);
        try {
            const res = await fetch(`${config.URL}/colors/${id}`, { method: 'DELETE', credentials: 'include' });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                toast.error(data?.message ?? 'Błąd podczas usuwania koloru');
                return;
            }
            toast.success('Kolor został usunięty');
            if (editingId === id) resetForm();
            setConfirmDeleteId(null);
            await refresh();
        } catch {
            toast.error('Błąd serwera');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
            onMouseDown={e => {
                if (e.target === e.currentTarget && !saving) onClose();
            }}
        >
            <div className="bg-gray-900 rounded-xl shadow-2xl w-[32rem] max-w-[95vw] max-h-[85vh] flex flex-col p-6">
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-white">Lista kolorów</h2>
                    <button onClick={onClose} disabled={saving} className="text-gray-400 hover:text-white transition-colors">
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                <div className="flex flex-col gap-3 mb-5">
                    <div className="text-gray-300 text-sm">{editingId ? 'Edycja koloru' : 'Nowy kolor'}</div>
                    <div className="flex gap-2">
                        <input
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') handleSubmit();
                            }}
                            maxLength={NAME_MAX_LENGTH}
                            placeholder="Nazwa, np. Biały"
                            className="flex-1 min-w-0 bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-red-600 text-sm"
                        />
                        <input
                            value={hex}
                            onChange={e => setHex(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') handleSubmit();
                            }}
                            maxLength={7}
                            placeholder="#FFFFFF"
                            className="w-28 bg-gray-800 text-white rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-red-600 text-sm font-mono uppercase"
                        />
                        <input
                            type="color"
                            value={normalizedHex ?? '#000000'}
                            onChange={e => setHex(e.target.value.toUpperCase())}
                            aria-label="Wybierz kolor"
                            className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-gray-700 bg-gray-800 p-1"
                        />
                    </div>
                    {hex.length > 1 && !normalizedHex && (
                        <p className="text-red-400 text-xs">Podaj poprawny kod HEX, np. #FFFFFF lub #FFF.</p>
                    )}
                    <div className="flex gap-3">
                        {editingId && (
                            <button
                                onClick={resetForm}
                                disabled={saving}
                                className="flex-1 py-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors text-sm"
                            >
                                Anuluj edycję
                            </button>
                        )}
                        <button
                            onClick={handleSubmit}
                            disabled={saving || !isValid}
                            className="flex-1 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold transition-colors disabled:opacity-50 text-sm"
                        >
                            {saving ? 'Zapisywanie...' : editingId ? 'Zapisz zmiany' : 'Dodaj kolor'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto -mr-2 pr-2">
                    {loading ? (
                        <p className="text-gray-400 italic text-sm">Ładowanie...</p>
                    ) : colors.length === 0 ? (
                        <p className="text-gray-400 italic text-sm">Brak zdefiniowanych kolorów</p>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {colors.map(color => (
                                <li
                                    key={color._id}
                                    className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                                        editingId === color._id ? 'bg-gray-800 ring-1 ring-red-600' : 'bg-gray-800/60'
                                    }`}
                                >
                                    <span
                                        className="h-6 w-6 shrink-0 rounded border border-gray-600"
                                        style={{ backgroundColor: color.hex }}
                                    />
                                    <span className="flex-1 min-w-0 truncate text-sm text-white">{color.name}</span>
                                    <span className="font-mono text-xs text-gray-400">{color.hex}</span>

                                    {confirmDeleteId === color._id ? (
                                        <div className="flex items-center gap-2 text-xs">
                                            <button
                                                onClick={() => handleDelete(color._id)}
                                                disabled={saving}
                                                className="rounded bg-red-700 px-2 py-1 text-white hover:bg-red-600"
                                            >
                                                Usuń
                                            </button>
                                            <button
                                                onClick={() => setConfirmDeleteId(null)}
                                                className="rounded bg-gray-700 px-2 py-1 text-gray-300 hover:bg-gray-600"
                                            >
                                                Nie
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() => startEdit(color)}
                                                className="p-2 text-gray-400 hover:text-white transition-colors"
                                                aria-label={`Edytuj ${color.name}`}
                                            >
                                                <FontAwesomeIcon icon={faPen} className="text-xs" />
                                            </button>
                                            <button
                                                onClick={() => setConfirmDeleteId(color._id)}
                                                className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                                                aria-label={`Usuń ${color.name}`}
                                            >
                                                <FontAwesomeIcon icon={faTrash} className="text-xs" />
                                            </button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};