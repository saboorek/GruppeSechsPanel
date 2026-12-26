export interface Permissions {
    hasAdminAccess: boolean;
}

export const PERMISSION_LABELS: Record<keyof Permissions, string> = {
    hasAdminAccess: 'Dostęp do panelu administratora',
};

export const emptyPermissions = (): Permissions =>
    Object.fromEntries(
        Object.keys(PERMISSION_LABELS).map(k => [k, false])
    ) as unknown as Permissions;