const AVATAR_PALETTE = [
    '#5865F2', // Blurple
    '#3BA55C', // Emerald
    '#EB459E', // Fuchsia
    '#ED4245', // Crimson
    '#FAA61A', // Amber
    '#00A8FC', // Sky Blue
    '#9B59B6', // Purple
    '#1ABC9C', // Teal
];

export function getInitials(firstName: string, lastName: string): string {
    const first = firstName?.trim().charAt(0) ?? '';
    const last = lastName?.trim().charAt(0) ?? '';
    const initials = `${first}${last}`.toUpperCase();
    return initials || '??';
}

function hashString(input: string): number {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
        hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
    }
    return hash;
}

export function generateInitialsAvatar(firstName: string, lastName: string): string {
    const initials = getInitials(firstName, lastName);
    const fullName = `${firstName.trim()} ${lastName.trim()}`.toLowerCase();
    const bgColor = AVATAR_PALETTE[hashString(fullName) % AVATAR_PALETTE.length];

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" rx="128" fill="${bgColor}" />
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="96" font-weight="700" letter-spacing="4">${initials}</text>
</svg>`;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveAvatarUrl(
    avatarUrl: string | null | undefined,
    firstName: string,
    lastName: string
): string {
    const trimmed = avatarUrl?.trim();
    if (trimmed) {
        return trimmed;
    }
    return generateInitialsAvatar(firstName, lastName);
}