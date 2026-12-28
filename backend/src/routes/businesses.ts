import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isAuthenticated } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { Business, BUSINESS_LIMITS } from '../models/Business';
import { Contract, CONTRACT_DESCRIPTION_MAX_LENGTH } from '../models/Contract';
import { BusinessEvent } from '../models/BusinessEvent';
import { Color } from '../models/Color';
import { getContractStatus, summarizeContracts } from '../utils/contracts';
import { getCharacterId, serializeEvent, sortEvents } from '../utils/events';
import { logEvent, actorFrom } from '../utils/logger';

const router = Router();

const canView = requirePermission('hasBusinessAccess');
const canManage = requirePermission('canManageBusinesses');

const L = BUSINESS_LIMITS;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

type Parsed<T> = { data: T } | { error: string };

function parseBusiness(body: any): Parsed<{
    name: string;
    address: string;
    ownerName: string;
    ownerPhone: string;
    authorizedPersons: { name: string; phone: string }[];
}> {
    const name = str(body?.name);
    const address = str(body?.address);
    const ownerName = str(body?.ownerName);
    const ownerPhone = str(body?.ownerPhone);

    if (!name) return { error: 'Nazwa biznesu jest wymagana' };
    if (!address) return { error: 'Adres biznesu jest wymagany' };
    if (!ownerName) return { error: 'Imię i nazwisko właściciela jest wymagane' };
    if (name.length > L.name || address.length > L.address || ownerName.length > L.person || ownerPhone.length > L.phone) {
        return { error: 'Jedno z pól jest zbyt długie' };
    }

    const rawPersons = Array.isArray(body?.authorizedPersons) ? body.authorizedPersons : [];
    if (rawPersons.length > L.authorizedPersons) {
        return { error: `Maksymalna liczba osób upoważnionych to ${L.authorizedPersons}` };
    }

    const authorizedPersons: { name: string; phone: string }[] = [];
    for (const p of rawPersons) {
        const personName = str(p?.name);
        const personPhone = str(p?.phone);
        if (!personName) return { error: 'Każda osoba upoważniona musi mieć imię i nazwisko' };
        if (personName.length > L.person || personPhone.length > L.phone) {
            return { error: 'Dane osoby upoważnionej są zbyt długie' };
        }
        authorizedPersons.push({ name: personName, phone: personPhone });
    }

    return { data: { name, address, ownerName, ownerPhone, authorizedPersons } };
}

// Daty z formularza (YYYY-MM-DD): początek umowy o 00:00, koniec o 23:59:59 danego dnia
const parseDay = (v: unknown, edge: 'start' | 'end'): Date | null => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    const d = new Date(`${v}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}`);
    return Number.isNaN(d.getTime()) ? null : d;
};

const serializeBusiness = (b: any, contracts: any[]) => ({
    _id: b._id,
    name: b.name,
    address: b.address,
    ownerName: b.ownerName,
    ownerPhone: b.ownerPhone,
    authorizedPersons: b.authorizedPersons ?? [],
    threatLevel: b.threatLevel ?? null,
    mapLocation: b.mapLocation ?? null,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    ...summarizeContracts(contracts),
});

const logBusiness = (
    req: Request,
    action: string,
    message: string,
    meta: Record<string, unknown>,
    level: 'info' | 'warn' = 'info'
) => {
    void logEvent({ category: 'businesses', action, message, level, ...actorFrom(req), meta });
};

const validId = (res: Response, id: string, label = 'biznesu') => {
    if (mongoose.isValidObjectId(id)) return true;
    res.status(400).json({ message: `Nieprawidłowe ID ${label}` });
    return false;
};

router.get('/', isAuthenticated, canView, async (_req: Request, res: Response) => {
    try {
        const [businesses, contracts] = await Promise.all([
            Business.find()
                .select('-notes')
                .populate('threatLevel', 'name hex')
                .collation({ locale: 'pl' })
                .sort({ name: 1 })
                .lean(),
            Contract.find().select('businessId signedAt endsAt terminatedAt').lean(),
        ]);

        const byBusiness = new Map<string, any[]>();
        for (const c of contracts) {
            const key = String(c.businessId);
            byBusiness.set(key, [...(byBusiness.get(key) ?? []), c]);
        }

        res.json(businesses.map(b => serializeBusiness(b, byBusiness.get(String(b._id)) ?? [])));
    } catch (err) {
        console.error('[GET /businesses]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania biznesów' });
    }
});

router.get('/:id', isAuthenticated, canView, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!validId(res, id)) return;

        const business: any = await Business.findById(id).populate('threatLevel', 'name hex').lean();
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        const [contracts, events] = await Promise.all([
            Contract.find({ businessId: id }).lean(),
            BusinessEvent.find({ businessId: id }).lean(),
        ]);
        const now = new Date();
        const withStatus = contracts
            .map(c => ({ ...c, status: getContractStatus(c, now) }))
            .sort((a, b) =>
                Number(b.status === 'active') - Number(a.status === 'active') || +b.signedAt - +a.signedAt
            );
        const characterId = getCharacterId(req);

        res.json({
            ...serializeBusiness(business, contracts),
            notes: [...(business.notes ?? [])].reverse(),
            contracts: withStatus,
            events: sortEvents(events.map(e => serializeEvent(e, characterId, now))),
        });
    } catch (err) {
        console.error('[GET /businesses/:id]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania biznesu' });
    }
});

router.post('/', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const parsed = parseBusiness(req.body);
        if ('error' in parsed) return res.status(400).json({ message: parsed.error });

        const business = await Business.create(parsed.data);
        logBusiness(req, 'business.create', `Dodano biznes "${business.name}"`, { businessId: business._id.toString() });

        res.status(201).json({ _id: business._id });
    } catch (err) {
        console.error('[POST /businesses]', err);
        res.status(500).json({ message: 'Błąd podczas dodawania biznesu' });
    }
});

router.put('/:id', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!validId(res, id)) return;

        const parsed = parseBusiness(req.body);
        if ('error' in parsed) return res.status(400).json({ message: parsed.error });

        const update: Record<string, unknown> = { ...parsed.data };

        if ('threatLevel' in (req.body ?? {})) {
            const t = req.body.threatLevel;
            if (t === null || t === '') {
                update.threatLevel = null;
            } else {
                if (!mongoose.isValidObjectId(t) || !(await Color.exists({ _id: t }))) {
                    return res.status(400).json({ message: 'Nieprawidłowy poziom zagrożenia' });
                }
                update.threatLevel = t;
            }
        }

        const business = await Business.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        logBusiness(req, 'business.update', `Zmieniono dane biznesu "${business.name}"`, { businessId: id });
        res.json({ _id: business._id });
    } catch (err) {
        console.error('[PUT /businesses/:id]', err);
        res.status(500).json({ message: 'Błąd podczas zapisywania biznesu' });
    }
});

router.delete('/:id', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!validId(res, id)) return;

        const business = await Business.findByIdAndDelete(id);
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        const { deletedCount } = await Contract.deleteMany({ businessId: id });
        await BusinessEvent.deleteMany({ businessId: id });
        logBusiness(req, 'business.delete', `Usunięto biznes "${business.name}" wraz z umowami (${deletedCount})`, { businessId: id }, 'warn');

        res.json({ message: 'Biznes został usunięty' });
    } catch (err) {
        console.error('[DELETE /businesses/:id]', err);
        res.status(500).json({ message: 'Błąd podczas usuwania biznesu' });
    }
});

// --- Notatki wewnętrzne ---

router.post('/:id/notes', isAuthenticated, canView, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!validId(res, id)) return;

        const content = str(req.body?.content);
        if (!content) return res.status(400).json({ message: 'Treść notatki jest wymagana' });
        if (content.length > L.note) {
            return res.status(400).json({ message: `Notatka może mieć maksymalnie ${L.note} znaków` });
        }

        const author = actorFrom(req).actorName ?? 'Nieznany';
        const business = await Business.findByIdAndUpdate(id, { $push: { notes: { content, author } } }, { new: true });
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        logBusiness(req, 'business.note.add', `Dodano notatkę do biznesu "${business.name}"`, { businessId: id });
        res.status(201).json(business.notes[business.notes.length - 1]);
    } catch (err) {
        console.error('[POST /businesses/:id/notes]', err);
        res.status(500).json({ message: 'Błąd podczas dodawania notatki' });
    }
});

router.delete('/:id/notes/:noteId', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const noteId = String(req.params.noteId);
        if (!validId(res, id) || !validId(res, noteId, 'notatki')) return;

        const business = await Business.findOneAndUpdate(
            { _id: id, 'notes._id': noteId },
            { $pull: { notes: { _id: noteId } } },
            { new: true }
        );
        if (!business) return res.status(404).json({ message: 'Nie znaleziono notatki' });

        logBusiness(req, 'business.note.delete', `Usunięto notatkę z biznesu "${business.name}"`, { businessId: id, noteId });
        res.json({ message: 'Notatka została usunięta' });
    } catch (err) {
        console.error('[DELETE /businesses/:id/notes/:noteId]', err);
        res.status(500).json({ message: 'Błąd podczas usuwania notatki' });
    }
});

// --- Umowy ---

router.post('/:id/contracts', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!validId(res, id)) return;

        const signedAt = parseDay(req.body?.signedAt, 'start');
        const endsAt = parseDay(req.body?.endsAt, 'end');
        const description = str(req.body?.description);

        if (!signedAt || !endsAt) return res.status(400).json({ message: 'Podaj poprawne daty umowy' });
        if (endsAt <= signedAt) {
            return res.status(400).json({ message: 'Data zakończenia musi być późniejsza niż data podpisania' });
        }
        if (description.length > CONTRACT_DESCRIPTION_MAX_LENGTH) {
            return res.status(400).json({ message: `Opis może mieć maksymalnie ${CONTRACT_DESCRIPTION_MAX_LENGTH} znaków` });
        }

        const business = await Business.findById(id).select('name').lean();
        if (!business) return res.status(404).json({ message: 'Nie znaleziono biznesu' });

        const contract = await Contract.create({
            businessId: id,
            signedAt,
            endsAt,
            description,
            createdBy: actorFrom(req).actorName ?? '',
        });

        logBusiness(req, 'business.contract.create', `Dodano umowę do biznesu "${business.name}"`, {
            businessId: id,
            contractId: contract._id.toString(),
        });
        res.status(201).json(contract);
    } catch (err) {
        console.error('[POST /businesses/:id/contracts]', err);
        res.status(500).json({ message: 'Błąd podczas dodawania umowy' });
    }
});

router.patch('/:id/contracts/:contractId/terminate', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const contractId = String(req.params.contractId);
        if (!validId(res, id) || !validId(res, contractId, 'umowy')) return;

        const contract = await Contract.findOneAndUpdate(
            { _id: contractId, businessId: id, terminatedAt: null },
            { $set: { terminatedAt: new Date() } },
            { new: true }
        );
        if (!contract) return res.status(404).json({ message: 'Umowa nie istnieje lub została już rozwiązana' });

        logBusiness(req, 'business.contract.terminate', 'Rozwiązano umowę', { businessId: id, contractId }, 'warn');
        res.json(contract);
    } catch (err) {
        console.error('[PATCH /businesses/:id/contracts/:contractId/terminate]', err);
        res.status(500).json({ message: 'Błąd podczas rozwiązywania umowy' });
    }
});

router.delete('/:id/contracts/:contractId', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const contractId = String(req.params.contractId);
        if (!validId(res, id) || !validId(res, contractId, 'umowy')) return;

        const contract = await Contract.findOneAndDelete({ _id: contractId, businessId: id });
        if (!contract) return res.status(404).json({ message: 'Nie znaleziono umowy' });

        logBusiness(req, 'business.contract.delete', 'Usunięto umowę', { businessId: id, contractId }, 'warn');
        res.json({ message: 'Umowa została usunięta' });
    } catch (err) {
        console.error('[DELETE /businesses/:id/contracts/:contractId]', err);
        res.status(500).json({ message: 'Błąd podczas usuwania umowy' });
    }
});

export default router;