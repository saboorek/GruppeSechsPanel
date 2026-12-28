export interface ThreatColor {
    _id: string;
    name: string;
    hex: string;
}

export interface AuthorizedPerson {
    name: string;
    phone: string;
}

export interface BusinessSummary {
    _id: string;
    name: string;
    address: string;
    ownerName: string;
    ownerPhone: string;
    threatLevel: ThreatColor | null;
    isProtectionActive: boolean;
    lastContractSignedAt: string | null;
    contractEndsAt: string | null;
}

export interface BusinessNote {
    _id: string;
    content: string;
    author: string;
    createdAt: string;
}

export type ContractStatus = 'active' | 'pending' | 'expired' | 'terminated';

export interface Contract {
    _id: string;
    signedAt: string;
    endsAt: string;
    terminatedAt: string | null;
    description: string;
    createdBy: string;
    status: ContractStatus;
}

export type EventStatus = 'upcoming' | 'ongoing' | 'finished';

export interface EventAttendee {
    characterId: string;
    name: string;
}

export interface BusinessEvent {
    _id: string;
    businessId: string;
    business: { _id: string; name: string; address: string } | null;
    name: string;
    startsAt: string;
    endsAt: string;
    requiredStaff: number;
    location: string;
    createdBy: string;
    attendees: EventAttendee[];
    isAttending: boolean;
    status: EventStatus;
}

export interface BusinessDetail extends BusinessSummary {
    authorizedPersons: AuthorizedPerson[];
    mapLocation: { lat: number; lng: number } | null;
    notes: BusinessNote[];
    contracts: Contract[];
    events: BusinessEvent[];
    createdAt: string;
    updatedAt: string;
}