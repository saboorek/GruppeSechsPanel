import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isAuthenticated } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { Business } from '../models/Business';
import { BusinessEvent, EVENT_LIMITS } from '../models/BusinessEvent';
import { deleteEventThread, notifyAttendance, notifyEventCreated } from '../utils/discordEvents';
import { getCharacterId, serializeEvent } from '../utils/events';
import { logEvent, actorFrom } from '../utils/logger';

const router = Router();

const canView = requirePermission('hasBusinessAccess');
const canManage = requirePermission('canManageBusinesses');

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const parseDate = (v: unknown): Date | null => {
    if (typeof v !== 'string') return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
};

const log = (req: Request, action: string, message: string, meta: Record<string, unknown>, level: 'info' | 'warn' = 'info') => {
    void logEvent({ category: 'businesses', action, message, level, ...actorFrom(req), meta });
};

router.get('/upcoming', isAuthenticated, canView, async (req: Request, res: Response) => {
    try {
        const now = new Date();
        const events = await BusinessEvent.find({ endsAt: { $gte: now } })
            .populate('businessId', 'name address')
            .sort({ startsAt: 1 })
            .limit(30)
            .lean();

        const characterId = getCharacterId(req);
        res.json(events.map(e => serializeEvent(e, characterId, now)));
    } catch (err) {
        console.error('[GET /events/upcoming]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania obstaw' });
    }
});

router.post('/', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const businessId = str(req.body?.businessId);
        if (!mongoose.isValidObjectId(businessId)) return res.status(400).json({ message: 'Nieprawidłowe ID biznesu' });

        const name = str(req.body?.name);
        const location = str(req.body?.location);
        const startsAt = parseDate(req.body?.startsAt);
        const endsAt = parseDate(req.body?.endsAt);
        const requiredStaff = Number(req.body?.requiredStaff);

        if (!name) return res.status(400).json({ message: 'Nazwa wydarzenia jest wymagana' });
        if (name.length > EVENT_LIMITS.name || location.length > EVENT_LIMITS.location) {
            return res.status(400).json({ message: 'Jedno z pól jest zbyt długie' });
        }
        if (!startsAt || !endsAt) return res.status(400).json({ message: 'Podaj poprawne daty wydarzenia' });
        if (endsAt <= startsAt) return res.status(400).json({ message: 'Zakończenie musi być późniejsze niż rozpoczęcie' });
        if (endsAt <= new Date()) return res.status(400).json({ message: 'Wydarzenie nie może kończyć się w przeszłości' });
        if (!Number.isInteger(requiredStaff) || requiredStaff < 1 || requiredStaff > EVENT_LIMITS.maxStaff) {
            return res.status(400).json({ message: `Wymagany personel: 1–${EVENT_LIMITS.maxStaff}` });
        }

        const business = await Business.findById(businessId).select('name').lean();
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        const event = await BusinessEvent.create({
            businessId,
            name,
            startsAt,
            endsAt,
            requiredStaff,
            location,
            createdBy: actorFrom(req).actorName ?? '',
        });

        log(req, 'business.event.create', `Dodano obstawę "${name}" w biznesie "${business.name}"`, {
            businessId,
            eventId: event._id.toString(),
        });
        res.status(201).json({ _id: event._id });

        void notifyEventCreated(event._id.toString());
    } catch (err) {
        console.error('[POST /events]', err);
        res.status(500).json({ message: 'Błąd podczas dodawania obstawy' });
    }
});

router.delete('/:eventId', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const eventId = String(req.params.eventId);
        if (!mongoose.isValidObjectId(eventId)) return res.status(400).json({ message: 'Nieprawidłowe ID obstawy' });

        const event = await BusinessEvent.findByIdAndDelete(eventId);
        if (!event) return res.status(404).json({ message: 'Nie znaleziono obstawy' });

        log(req, 'business.event.delete', `Usunięto obstawę "${event.name}"`, { eventId, businessId: event.businessId.toString() }, 'warn');
        res.json({ message: 'Obstawa została usunięta' });

        void deleteEventThread(event.discordThreadId);
    } catch (err) {
        console.error('[DELETE /events/:eventId]', err);
        res.status(500).json({ message: 'Błąd podczas usuwania obstawy' });
    }
});

router.post('/:eventId/attend', isAuthenticated, canView, async (req: Request, res: Response) => {
    try {
        const eventId = String(req.params.eventId);
        if (!mongoose.isValidObjectId(eventId)) return res.status(400).json({ message: 'Nieprawidłowe ID obstawy' });

        const char = (req.session as any)?.activeCharacter;
        const characterId = getCharacterId(req);
        if (!char || !characterId) return res.status(400).json({ message: 'Wybierz postać, aby zapisać się na obstawę' });

        const characterName = `${char.firstName} ${char.lastName}`;
        const result = await BusinessEvent.updateOne(
            { _id: eventId, endsAt: { $gt: new Date() }, 'attendees.characterId': { $ne: characterId } },
            { $push: { attendees: { characterId, name: characterName, signedAt: new Date() } } }
        );

        if (result.modifiedCount === 0) {
            const exists = await BusinessEvent.exists({ _id: eventId });
            if (!exists) return res.status(404).json({ message: 'Nie znaleziono obstawy' });
            return res.status(409).json({ message: 'Jesteś już zapisany lub obstawa się zakończyła' });
        }

        res.json({ message: 'Zapisano na listę obecności' });

        void notifyAttendance(eventId, characterName);
    } catch (err) {
        console.error('[POST /events/:eventId/attend]', err);
        res.status(500).json({ message: 'Błąd podczas zapisywania na obstawę' });
    }
});

router.delete('/:eventId/attend', isAuthenticated, canView, async (req: Request, res: Response) => {
    try {
        const eventId = String(req.params.eventId);
        if (!mongoose.isValidObjectId(eventId)) return res.status(400).json({ message: 'Nieprawidłowe ID obstawy' });

        const characterId = getCharacterId(req);
        if (!characterId) return res.status(400).json({ message: 'Wybierz postać' });

        const result = await BusinessEvent.updateOne(
            { _id: eventId, endsAt: { $gt: new Date() } },
            { $pull: { attendees: { characterId } } }
        );
        if (result.matchedCount === 0) return res.status(404).json({ message: 'Nie znaleziono obstawy lub już się zakończyła' });

        res.json({ message: 'Wypisano z listy obecności' });
    } catch (err) {
        console.error('[DELETE /events/:eventId/attend]', err);
        res.status(500).json({ message: 'Błąd podczas wypisywania z obstawy' });
    }
});

export default router;