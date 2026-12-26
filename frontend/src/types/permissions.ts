export interface Permissions {
    hasAdminAccess: boolean;
    canManagePanelSettings: boolean;
}

export const PERMISSION_LABELS: Record<keyof Permissions, string> = {
    hasAdminAccess: 'Dostęp do panelu administratora',
    canManagePanelSettings: 'Zarządzanie ustawieniami panelu',
};

export const emptyPermissions = (): Permissions =>
    Object.fromEntries(
        Object.keys(PERMISSION_LABELS).map(k => [k, false])
    ) as unknown as Permissions;