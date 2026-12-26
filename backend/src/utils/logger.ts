import type { Request } from 'express';
import { Log, type LogCategory, type LogLevel } from '../models/Log';

interface LogEntry {
    category: LogCategory;
    action: string;
    message: string;
    level?: LogLevel;
    actorDiscordId?: string | null;
    actorName?: string | null;
    meta?: Record<string, unknown> | null;
}

export const actorFrom = (req: Request) => {
    const user = req.user as any;
    const char = (req.session as any)?.activeCharacter;
    return {
        actorDiscordId: user?.id ?? null,
        actorName: char ? `${char.firstName} ${char.lastName}` : (user?.username ?? null),
    };
};

export async function logEvent(entry: LogEntry): Promise<void> {
    const level = entry.level ?? 'info';
    const print = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    print(`[${entry.category}] ${entry.action}: ${entry.message}`, entry.meta ?? '');

    try {
        await Log.create({ ...entry, level });
    } catch (err) {
        console.error('❌ Failed to save log:', err);
    }
}