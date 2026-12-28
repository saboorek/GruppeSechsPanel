import mongoose, { Schema, Document } from "mongoose";

export type RoleType = 'role' | 'rank';

export interface IPermissions {
    // === Administracja ===
    hasAdminAccess: boolean;
    hasRolePageAccess: boolean;
    hasCharacterPageAccess: boolean;
    canManagePanelSettings: boolean;
    canEditRoles: boolean;
    canEditRanks: boolean;
    canManageCharacters: boolean;

    // === Ogólne ===
    hasDashboardAccess: boolean;
    hasBusinessAccess: boolean;
    canManageBusinesses: boolean;

}

export interface IRole extends Document {
    name: string;
    type: RoleType;
    icon?: string | null;
    permissions: IPermissions;
    createdAt: Date;
}

const PermissionsSchema = new Schema<IPermissions>({
    hasAdminAccess: { type: Boolean, default: false },
    hasRolePageAccess: { type: Boolean, default: false },
    hasCharacterPageAccess: { type: Boolean, default: false },
    canManagePanelSettings: { type: Boolean, default: false },
    canEditRoles: { type: Boolean, default: false },
    canEditRanks: { type: Boolean, default: false },
    canManageCharacters: { type: Boolean, default: false },
    hasDashboardAccess: { type: Boolean, default: false },
    hasBusinessAccess: { type: Boolean, default: false },
    canManageBusinesses: { type: Boolean, default: false },
}, {_id: false });

export const PERMISSION_KEYS = Object.keys(PermissionsSchema.paths) as (keyof IPermissions)[];

const RoleSchema = new Schema<IRole>({
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ['role', 'rank'], default: 'role' },
    icon: { type: String, default: null },
    permissions: { type: PermissionsSchema, default: () => ({}) },
    createdAt: { type: Date, default: Date.now },
});

export const Role = mongoose.model<IRole>("Role", RoleSchema);