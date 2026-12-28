import mongoose, { Schema, Document } from 'mongoose';

export const EVENT_LIMITS = { name: 120, location: 200, maxStaff: 500 } as const;

export interface IEventAttendee {
    characterId: mongoose.Types.ObjectId;
    name: string;
    signedAt: Date;
}

export interface IBusinessEvent extends Document {
    businessId: mongoose.Types.ObjectId;
    name: string;
    startsAt: Date;
    endsAt: Date;
    requiredStaff: number;
    location: string;
    createdBy: string;
    attendees: IEventAttendee[];
    discordThreadId: string;
    createdAt: Date;
}

const AttendeeSchema = new Schema<IEventAttendee>({
    characterId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    signedAt: { type: Date, default: Date.now },
}, { _id: false });

const BusinessEventSchema = new Schema<IBusinessEvent>({
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: EVENT_LIMITS.name },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true },
    requiredStaff: { type: Number, required: true, min: 1, max: EVENT_LIMITS.maxStaff },
    location: { type: String, default: '', trim: true, maxlength: EVENT_LIMITS.location },
    createdBy: { type: String, default: '' },
    attendees: { type: [AttendeeSchema], default: [] },
    discordThreadId: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const BusinessEvent = mongoose.model<IBusinessEvent>('BusinessEvent', BusinessEventSchema);