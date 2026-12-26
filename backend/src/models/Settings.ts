import mongoose, { Schema, Document } from 'mongoose';

export interface ISettings extends Document {
    key: string;
    maxCharactersPerUser: number;
}

const SettingsSchema = new Schema<ISettings>({
    key: { type: String, required: true, unique: true, default: 'global' },
    maxCharactersPerUser: { type: Number, default: 1, min: 1 },
});

export const Settings = mongoose.model<ISettings>('Settings', SettingsSchema);

export async function getMaxCharacters(): Promise<number> {
    const s = await Settings.findOneAndUpdate(
        { key: 'global' },
        { $setOnInsert: { key: 'global', maxCharactersPerUser: 1 } },
        { upsert: true, new: true }
    );
    return s.maxCharactersPerUser;
}