import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isAuthenticated } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { Color, COLOR_NAME_MAX_LENGTH } from '../models/Color';
import { normalizeHex } from '../utils/color';
import { logEvent, actorFrom } from '../utils/logger';

const router = Router();

const canManage = requirePermission('canManagePanelSettings');

const isDuplicateError = (err: unknown) => (err as { code?: number })?.code === 11000;

function parseBody(body: any): { name: string; hex: string } | { error: string } {
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name) return { error: 'Nazwa koloru jest wymagana' };
    if (name.length > COLOR_NAME_MAX_LENGTH) {
        return { error: `Nazwa koloru może mieć maksymalnie ${COLOR_NAME_MAX_LENGTH} znaków` };
    }
    const hex = normalizeHex(body?.hex);
    if (!hex) return { error: 'Nieprawidłowy kod HEX (np. #FFFFFF)' };
    return { name, hex };
}

router.get('/', isAuthenticated, async (_req: Request, res: Response) => {
    try {
        const colors = await Color.find().collation({ locale: 'pl' }).sort({ name: 1 }).lean();
        res.json(colors);
    } catch (err) {
        console.error('[GET /colors]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania kolorów' });
    }
});

router.post('/', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const parsed = parseBody(req.body);
        if ('error' in parsed) return res.status(400).json({ message: parsed.error });

        const color = await Color.create(parsed);

        void logEvent({
            category: 'system',
            action: 'color.create',
            message: `Dodano kolor "${color.name}" (${color.hex})`,
            level: 'info',
            ...actorFrom(req),
            meta: { colorId: color._id.toString(), name: color.name, hex: color.hex },
        });

        res.status(201).json(color);
    } catch (err) {
        if (isDuplicateError(err)) return res.status(409).json({ message: 'Kolor o takiej nazwie już istnieje' });
        console.error('[POST /colors]', err);
        res.status(500).json({ message: 'Błąd podczas dodawania koloru' });
    }
});

router.put('/:id', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Nieprawidłowe ID koloru' });

        const parsed = parseBody(req.body);
        if ('error' in parsed) return res.status(400).json({ message: parsed.error });

        const before = await Color.findById(id).lean();
        if (!before) return res.status(404).json({ message: 'Nie znaleziono koloru' });

        const color = await Color.findByIdAndUpdate(id, { $set: parsed }, { new: true, runValidators: true });
        if (!color) return res.status(404).json({ message: 'Nie znaleziono koloru' });

        void logEvent({
            category: 'system',
            action: 'color.update',
            message: `Zmieniono kolor "${before.name}" (${before.hex}) → "${color.name}" (${color.hex})`,
            level: 'info',
            ...actorFrom(req),
            meta: { colorId: id, before: { name: before.name, hex: before.hex }, after: { name: color.name, hex: color.hex } },
        });

        res.json(color);
    } catch (err) {
        if (isDuplicateError(err)) return res.status(409).json({ message: 'Kolor o takiej nazwie już istnieje' });
        console.error('[PUT /colors/:id]', err);
        res.status(500).json({ message: 'Błąd podczas zapisywania koloru' });
    }
});

router.delete('/:id', isAuthenticated, canManage, async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Nieprawidłowe ID koloru' });

        const color = await Color.findByIdAndDelete(id);
        if (!color) return res.status(404).json({ message: 'Nie znaleziono koloru' });

        void logEvent({
            category: 'system',
            action: 'color.delete',
            message: `Usunięto kolor "${color.name}" (${color.hex})`,
            level: 'warn',
            ...actorFrom(req),
            meta: { colorId: id, name: color.name, hex: color.hex },
        });

        res.json({ message: 'Kolor został usunięty' });
    } catch (err) {
        console.error('[DELETE /colors/:id]', err);
        res.status(500).json({ message: 'Błąd podczas usuwania koloru' });
    }
});

export default router;