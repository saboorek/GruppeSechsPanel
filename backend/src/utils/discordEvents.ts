import { BusinessEvent } from '../models/BusinessEvent';

const API = 'https://discord.com/api/v10';
const COLOR_CREATED = 0xb91c1c;
const COLOR_ATTEND = 0x16a34a;

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
const unix = (d: Date) => Math.floor(new Date(d).getTime() / 1000);

async function discordRequest<T>(path: string, method: 'POST' | 'DELETE', body?: unknown): Promise<T | null> {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return null;

    try {
        const res = await fetch(`${API}${path}`, {
            method,
            headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
            console.error('[discord] API error', method, path, res.status, await res.text().catch(() => ''));
            return null;
        }
        return method === 'DELETE' ? ({} as T) : ((await res.json()) as T);
    } catch (err) {
        console.error('[discord] Request failed', method, path, err);
        return null;
    }
}

const sendEmbed = (channelId: string, embed: Record<string, unknown>) =>
    discordRequest<{ id: string }>(`/channels/${channelId}/messages`, 'POST', {
        embeds: [embed],
        allowed_mentions: { parse: [] },
    });

const loadEvent = (eventId: string) =>
    BusinessEvent.findById(eventId).populate('businessId', 'name address').lean<any>();

const businessUrl = (businessId: unknown) => {
    const base = process.env.FRONTEND_URL;
    return base ? `${base.replace(/\/$/, '')}/businesses/${businessId}` : undefined;
};

export async function notifyEventCreated(eventId: string): Promise<void> {
    const channelId = process.env.DISCORD_CHANNEL_EVENTS;
    if (!channelId) return;

    const event = await loadEvent(eventId);
    if (!event) return;

    const business = event.businessId;
    const location = event.location || business?.address || '—';

    const message = await sendEmbed(channelId, {
        title: clip(`🛡️ Nowa obstawa: ${event.name}`, 256),
        url: businessUrl(business?._id),
        color: COLOR_CREATED,
        fields: [
            { name: 'Biznes', value: clip(business?.name ?? '—', 1024), inline: true },
            { name: 'Personel', value: `0 / ${event.requiredStaff}`, inline: true },
            { name: 'Lokalizacja', value: clip(location, 1024) },
            {
                name: 'Termin',
                value: `<t:${unix(event.startsAt)}:F> – <t:${unix(event.endsAt)}:F>\nStart: <t:${unix(event.startsAt)}:R>`,
            },
            { name: 'Dodał(a)', value: clip(event.createdBy || '—', 1024), inline: true },
        ],
        footer: { text: 'Zapisz się na liście obecności w panelu' },
        timestamp: new Date().toISOString(),
    });
    if (!message) return;

    const thread = await discordRequest<{ id: string }>(`/channels/${channelId}/messages/${message.id}/threads`, 'POST', {
        name: clip(event.name, 100),
        auto_archive_duration: 10080,
    });
    if (thread) {
        await BusinessEvent.updateOne({ _id: eventId }, { $set: { discordThreadId: thread.id } });
    }
}

export async function notifyAttendance(eventId: string, characterName: string): Promise<void> {
    const channelId = process.env.DISCORD_CHANNEL_EVENTS;
    if (!channelId) return;

    const event = await loadEvent(eventId);
    if (!event) return;

    await sendEmbed(event.discordThreadId || channelId, {
        title: clip(`✅ Nowy zapis: ${event.name}`, 256),
        url: businessUrl(event.businessId?._id),
        description: clip(`**${characterName}** zapisał(a) się na listę obecności.`, 4096),
        color: COLOR_ATTEND,
        fields: [
            { name: 'Personel', value: `${event.attendees.length} / ${event.requiredStaff}`, inline: true },
            { name: 'Biznes', value: clip(event.businessId?.name ?? '—', 1024), inline: true },
            { name: 'Start', value: `<t:${unix(event.startsAt)}:F> (<t:${unix(event.startsAt)}:R>)` },
        ],
        timestamp: new Date().toISOString(),
    });
}

export async function deleteEventThread(threadId: string): Promise<void> {
    if (!threadId) return;
    await discordRequest(`/channels/${threadId}`, 'DELETE');
}