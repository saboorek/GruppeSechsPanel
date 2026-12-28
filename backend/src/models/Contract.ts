import mongoose, { Schema, Document } from 'mongoose';

export const CONTRACT_DESCRIPTION_MAX_LENGTH = 500;

export interface IContract extends Document {
    businessId: mongoose.Types.ObjectId;
    signedAt: Date;
    endsAt: Date;
    terminatedAt: Date | null;
    description: string;
    createdBy: string;
    createdAt: Date;
}

const ContractSchema = new Schema<IContract>({
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    signedAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    terminatedAt: { type: Date, default: null },
    description: { type: String, default: '', trim: true, maxlength: CONTRACT_DESCRIPTION_MAX_LENGTH },
    createdBy: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const Contract = mongoose.model<IContract>('Contract', ContractSchema);