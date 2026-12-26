import mongoose, { Schema, Document } from 'mongoose';
import { LOGO_MODES } from '../utils/logoTheme';
import type { LogoMode } from '../utils/logoTheme';

export const SETTINGS_LIMITS = {
    maxCharactersPerUser: { min: 1, max: 10 },
} as const;

export interface ISettings extends Document {
    key: string;
    maxCharactersPerUser: number;
    logoMode: LogoMode;
    updatedBy?: string | null;
    updatedAt: Date;
}

const SettingsSchema = new Schema<ISettings>({
    key: { type: String, required: true, unique: true, default: 'global' },
    maxCharactersPerUser: {
        type: Number,
        default: 1,
        min: SETTINGS_LIMITS.maxCharactersPerUser.min,
        max: SETTINGS_LIMITS.maxCharactersPerUser.max,
    },
    logoMode: { type: String, enum: LOGO_MODES, default: 'auto' },
    updatedBy: { type: String, default: null },
}, { timestamps: { createdAt: false, updatedAt: true } });

export const Settings = mongoose.model<ISettings>('Settings', SettingsSchema);

export async function getSettings() {
    return Settings.findOneAndUpdate(
        { key: 'global' },
        { $setOnInsert: { key: 'global' } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
}

export async function getMaxCharacters(): Promise<number> {
    return (await getSettings()).maxCharactersPerUser;
}