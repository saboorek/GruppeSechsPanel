import { Router, Request, Response } from 'express';
import { Log, LOG_CATEGORIES } from '../models/Log';
import { isAuthenticated } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';


const router = Router();

router.get('/', isAuthenticated, requirePermission('hasAdminAccess'), async (req: Request, res: Response) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
        const { category, level, search } = req.query as Record<string, string | undefined>;

        const filter: Record<string, unknown> = {};
        if (category && (LOG_CATEGORIES as readonly string[]).includes(category)) filter.category = category;
        if (level && ['info', 'warn', 'error'].includes(level)) filter.level = level;
        if (search?.trim()) {
            const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ message: rx }, { actorName: rx }, { action: rx }];
        }

        const [logs, total] = await Promise.all([
            Log.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            Log.countDocuments(filter),
        ]);

        res.json({ logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
    } catch (err) {
        console.error('[GET /logs]', err);
        res.status(500).json({ message: 'Błąd serwera' });
    }
});

export default router;
