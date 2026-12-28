import type { Request } from 'express';

export type EventStatus = 'upcoming' | 'ongoing' | 'finished';

export const getEventStatus = (e: { startsAt: Date; endsAt: Date }, now = new Date()): EventStatus =>
    now < e.startsAt ? 'upcoming' : now < e.endsAt ? 'ongoing' : 'finished';

export const getCharacterId = (req: Request): string | null => {
    const id = (req.session as any)?.activeCharacter?._id;
    return id ? String(id) : null;
};

export const serializeEvent = (e: any, characterId: string | null, now = new Date()) => {
    const populated = e.businessId && typeof e.businessId === 'object' && 'name' in e.businessId;
    const attendees = (e.attendees ?? []).map((a: any) => ({ characterId: String(a.characterId), name: a.name }));

    return {
        _id: e._id,
        businessId: populated ? e.businessId._id : e.businessId,
        business: populated ? { _id: e.businessId._id, name: e.businessId.name, address: e.businessId.address } : null,
        name: e.name,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        requiredStaff: e.requiredStaff,
        location: e.location ?? '',
        createdBy: e.createdBy ?? '',
        attendees,
        isAttending: characterId ? attendees.some((a: any) => a.characterId === characterId) : false,
        status: getEventStatus(e, now),
    };
};

export const sortEvents = <T extends { status: EventStatus; startsAt: Date }>(list: T[]) =>
    [...list].sort((a, b) => {
        const aDone = a.status === 'finished';
        const bDone = b.status === 'finished';
        if (aDone !== bDone) return aDone ? 1 : -1;
        return aDone ? +b.startsAt - +a.startsAt : +a.startsAt - +b.startsAt;
    });