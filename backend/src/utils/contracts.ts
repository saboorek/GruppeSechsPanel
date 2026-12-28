export type ContractStatus = 'active' | 'pending' | 'expired' | 'terminated';

interface ContractDates {
    signedAt: Date;
    endsAt: Date;
    terminatedAt?: Date | null;
}

export const getContractStatus = (c: ContractDates, now: Date = new Date()): ContractStatus => {
    if (c.terminatedAt) return 'terminated';
    if (c.signedAt > now) return 'pending';
    if (c.endsAt <= now) return 'expired';
    return 'active';
};

export function summarizeContracts(contracts: ContractDates[]) {
    const now = new Date();
    const active = contracts
        .filter(c => getContractStatus(c, now) === 'active')
        .sort((a, b) => +b.endsAt - +a.endsAt)[0] ?? null;
    const latest = [...contracts].sort((a, b) => +b.signedAt - +a.signedAt)[0] ?? null;

    return {
        isProtectionActive: active !== null,
        lastContractSignedAt: latest?.signedAt ?? null,
        contractEndsAt: (active ?? latest)?.endsAt ?? null,
    };
}