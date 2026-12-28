import mongoose, { Schema, Document } from 'mongoose';

export const BUSINESS_LIMITS = {
    name: 100,
    address: 200,
    person: 100,
    phone: 30,
    note: 2000,
    authorizedPersons: 20,
} as const;

export interface IAuthorizedPerson {
    name: string;
    phone: string;
}

export interface IBusinessNote {
    _id: mongoose.Types.ObjectId;
    content: string;
    author: string;
    createdAt: Date;
}

export interface IBusiness extends Document {
    name: string;
    address: string;
    ownerName: string;
    ownerPhone: string;
    authorizedPersons: IAuthorizedPerson[];
    threatLevel: mongoose.Types.ObjectId | null;
    mapLocation: { lat: number; lng: number } | null;
    notes: IBusinessNote[];
    createdAt: Date;
    updatedAt: Date;
}

const AuthorizedPersonSchema = new Schema<IAuthorizedPerson>({
    name: { type: String, required: true, trim: true, maxlength: BUSINESS_LIMITS.person },
    phone: { type: String, default: '', trim: true, maxlength: BUSINESS_LIMITS.phone },
}, { _id: false });

const NoteSchema = new Schema<IBusinessNote>({
    content: { type: String, required: true, trim: true, maxlength: BUSINESS_LIMITS.note },
    author: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

const MapLocationSchema = new Schema({
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
}, { _id: false });

const BusinessSchema = new Schema<IBusiness>({
    name: { type: String, required: true, trim: true, maxlength: BUSINESS_LIMITS.name },
    address: { type: String, required: true, trim: true, maxlength: BUSINESS_LIMITS.address },
    ownerName: { type: String, required: true, trim: true, maxlength: BUSINESS_LIMITS.person },
    ownerPhone: { type: String, default: '', trim: true, maxlength: BUSINESS_LIMITS.phone },
    authorizedPersons: { type: [AuthorizedPersonSchema], default: [] },
    threatLevel: { type: Schema.Types.ObjectId, ref: 'Color', default: null },
    mapLocation: { type: MapLocationSchema, default: null },
    notes: { type: [NoteSchema], default: [] },
}, { timestamps: true });

BusinessSchema.index({ name: 1 });

export const Business = mongoose.model<IBusiness>('Business', BusinessSchema);