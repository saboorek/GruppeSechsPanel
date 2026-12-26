import { Router, Request, Response } from 'express';
import { isAuthenticated } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { Settings, getSettings, SETTINGS_LIMITS } from '../models/Settings';
import type { ISettings } from '../models/Settings';
import { LOGO_MODES, resolveLogoTheme } from '../utils/logoTheme';
import type { LogoMode } from '../utils/logoTheme';
import { logEvent, actorFrom } from '../utils/logger';

const router = Router();

const serialize = (s: ISettings) => ({
    maxCharactersPerUser: s.maxCharactersPerUser,
    logoMode: s.logoMode,
    activeLogoTheme: resolveLogoTheme(s.logoMode),
    updatedBy: s.updatedBy ?? null,
    updatedAt: s.updatedAt ?? null,
});

// Publiczny - logo jest widoczne także na stronie logowania
router.get('/public', async (_req: Request, res: Response) => {
    try {
        const s = await getSettings();
        res.set('Cache-Control', 'no-store');
        res.json({ logoMode: s.logoMode, logoTheme: resolveLogoTheme(s.logoMode) });
    } catch (err) {
        console.error('[GET /settings/public]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania ustawień' });
    }
});

router.get('/', isAuthenticated, requirePermission('canManagePanelSettings'), async (_req: Request, res: Response) => {
    try {
        res.json(serialize(await getSettings()));
    } catch (err) {
        console.error('[GET /settings]', err);
        res.status(500).json({ message: 'Błąd podczas pobierania ustawień' });
    }
});

router.patch('/', isAuthenticated, requirePermission('canManagePanelSettings'), async (req: Request, res: Response) => {
    try {
        const { maxCharactersPerUser, logoMode } = req.body ?? {};
        const update: Partial<Pick<ISettings, 'maxCharactersPerUser' | 'logoMode'>> = {};

        if (maxCharactersPerUser !== undefined) {
            const { min, max } = SETTINGS_LIMITS.maxCharactersPerUser;
            if (!Number.isInteger(maxCharactersPerUser) || maxCharactersPerUser < min || maxCharactersPerUser > max) {
                return res.status(400).json({ message: `Limit postaci musi być liczbą całkowitą z zakresu ${min}-${max}` });
            }
            update.maxCharactersPerUser = maxCharactersPerUser;
        }

        if (logoMode !== undefined) {
            if (!LOGO_MODES.includes(logoMode as LogoMode)) {
                return res.status(400).json({ message: 'Nieprawidłowy motyw logo' });
            }
            update.logoMode = logoMode as LogoMode;
        }

        if (Object.keys(update).length === 0) {
            return res.status(400).json({ message: 'Brak ustawień do zapisania' });
        }

        const actor = actorFrom(req);
        const before = await getSettings();
        const beforeSnapshot = serialize(before);

        const updated = await Settings.findOneAndUpdate(
            { key: 'global' },
            { $set: { ...update, updatedBy: actor.actorName } },
            { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
        );

        const changes = (Object.keys(update) as (keyof typeof update)[])
            .map(k => `${k}: ${before[k]} → ${updated[k]}`)
            .join(', ');

        void logEvent({
            category: 'system',
            action: 'settings.update',
            message: `Zmieniono ustawienia panelu (${changes})`,
            level: 'info',
            ...actor,
            meta: { before: beforeSnapshot, after: serialize(updated) },
        });

        res.json(serialize(updated));
    } catch (err) {
        console.error('[PATCH /settings]', err);
        res.status(500).json({ message: 'Błąd podczas zapisywania ustawień' });
    }
});

export default router;