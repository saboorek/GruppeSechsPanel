export interface BootEndpoint {
    path: string;
    critical?: boolean;
}

export const BOOT_ENDPOINTS: BootEndpoint[] = [
    { path: '/characters', critical: true },
    { path: '/roles/ranks', critical: true },
];