import { Schema, model } from 'mongoose';

export const LOG_CATEGORIES = ['auth', 'characters', 'roles', 'system', 'businesses'] as const;
export type LogCategory = typeof LOG_CATEGORIES[number];
export type LogLevel = 'info' | 'warn' | 'error';

const LogSchema = new Schema({
    category: { type: String, enum: LOG_CATEGORIES, required: true, index: true },
    level: { type: String, enum: ['info', 'warn', 'error'], required: true },
    action: { type: String, required: true },
    message: { type: String, required: true },
    actorDiscordId: { type: String, default: null },
    actorName: { type: String, default: null },
    meta: { type: Schema.Types.Mixed, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });

LogSchema.index({ createdAt: -1 });

export const Log = model('Log', LogSchema);