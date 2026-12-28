import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

interface Props {
    title: string;
    onClose: () => void;
    busy?: boolean;
    wide?: boolean;
    children: ReactNode;
}

export const Modal = ({ title, onClose, busy = false, wide = false, children }: Props) => {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !busy) onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose, busy]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
            onMouseDown={e => {
                if (e.target === e.currentTarget && !busy) onClose();
            }}
        >
            <div className={`bg-gray-900 rounded-xl shadow-2xl ${wide ? 'w-[40rem]' : 'w-[28rem]'} max-w-[95vw] max-h-[90vh] overflow-y-auto p-6`}>
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-white">{title}</h2>
                    <button onClick={onClose} disabled={busy} className="text-gray-400 hover:text-white transition-colors">
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
};