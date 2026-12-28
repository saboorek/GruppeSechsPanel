export interface Permissions {
    hasAdminAccess: boolean;
    canManagePanelSettings: boolean;
    hasBusinessAccess: boolean;
    canManageBusinesses: boolean;
}

export const PERMISSION_LABELS: Record<keyof Permissions, string> = {
    hasAdminAccess: 'Dostęp do panelu administratora',
    canManagePanelSettings: 'Zarządzanie ustawieniami panelu',
    hasBusinessAccess: 'Dostęp do biznesów',
    canManageBusinesses: 'Zarządzanie biznesami',
};

export const emptyPermissions = (): Permissions =>
    Object.fromEntries(
        Object.keys(PERMISSION_LABELS).map(k => [k, false])
    ) as unknown as Permissions;