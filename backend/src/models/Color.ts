import { Schema, model, Document } from 'mongoose';

export const COLOR_NAME_MAX_LENGTH = 40;

export interface IColor extends Document {
    name: string;
    hex: string;
    createdAt: Date;
    updatedAt: Date;
}

const ColorSchema = new Schema<IColor>({
    name: { type: String, required: true, trim: true, maxlength: COLOR_NAME_MAX_LENGTH },
    hex: { type: String, required: true, uppercase: true, match: /^#[0-9A-F]{6}$/ },
}, { timestamps: true });

ColorSchema.index({ name: 1 }, { unique: true, collation: { locale: 'pl', strength: 2 } });

export const Color = model<IColor>('Color', ColorSchema);