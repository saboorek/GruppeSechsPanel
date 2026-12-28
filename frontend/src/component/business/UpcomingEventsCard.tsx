import { useCallback, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays } from '@fortawesome/free-solid-svg-icons';
import { EventCard } from './EventCard';
import { apiRequest } from '../../utils/api';
import type { BusinessEvent } from '../../types/business';

export const UpcomingEventsCard = () => {
    const [events, setEvents] = useState<BusinessEvent[] | null>(null);

    const load = useCallback(async () => {
        const { ok, data } = await apiRequest<BusinessEvent[]>('/events/upcoming');
        setEvents(ok && data ? data : []);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <div className="bg-gray-800 border border-gray-700/50 text-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between border-b border-gray-700 pb-4 mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                    <FontAwesomeIcon icon={faCalendarDays} className="text-red-500" />
                    Najbliższe obstawy
                </h2>
            </div>

            {events === null ? (
                <p className="text-gray-400 text-sm italic">Ładowanie...</p>
            ) : events.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Brak zaplanowanych obstaw</p>
            ) : (
                <div className="flex flex-col gap-2">
                    {events.map(event => (
                        <EventCard key={event._id} event={event} showBusiness onChanged={load} />
                    ))}
                </div>
            )}
        </div>
    );
};