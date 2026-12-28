import { useEffect, useState } from "react";
import { faAward, faIdCard, faUserShield } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useCharacter } from "../context/CharacterContext";
import { usePermission } from "../hooks/usePermission";
import { UpcomingEventsCard } from "../component/business/UpcomingEventsCard";
import config from "../utils/config";
import { roleIconsMap } from "../utils/roleIcons";

interface Profile {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    idNumber: string | null;
    rank: { name: string; icon: string | null } | null;
}

export const Dashboard = () => {
    const { selectedCharacter } = useCharacter();
    const canViewBusinesses = usePermission('hasBusinessAccess');
    const [result, setResult] = useState<{ id: string; profile: Profile | null } | null>(null);

    const characterId = selectedCharacter?._id ?? selectedCharacter?.id;

    useEffect(() => {
        if (!characterId) return;
        const controller = new AbortController();

        fetch(`${config.URL}/characters/me/profile?characterId=${encodeURIComponent(characterId)}`, {
            credentials: 'include',
            signal: controller.signal,
        })
            .then(r => (r.ok ? r.json() : null))
            .catch(() => null)
            .then((profile: Profile | null) => {
                if (!controller.signal.aborted) setResult({ id: characterId, profile });
            });

        return () => controller.abort();
    }, [characterId]);

    const loading = Boolean(characterId) && result?.id !== characterId;
    const profile = result && result.id === characterId ? result.profile : null;
    const rankIcon = profile?.rank?.icon ? roleIconsMap[profile.rank.icon] : null;

    return (
        <div className='p-6 space-y-6'>
            <div className="bg-gray-800 border border-gray-700/50 text-white rounded-xl shadow-lg p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-gray-700 pb-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <FontAwesomeIcon icon={faUserShield} className="text-green-700" />
                        Access Granted
                    </h2>
                </div>

                {loading ? (
                    <p className="text-gray-400 text-sm italic">Pobieranie danych postaci...</p>
                ) : profile && (
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <div className="w-24 h-24 rounded-full bg-gray-900 border-2 border-gray-700 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                            {profile.avatarUrl ? (
                                <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <FontAwesomeIcon icon={faUserShield} className="text-gray-600 text-3xl" />
                            )}
                        </div>

                        <div className="text-center md:text-left space-y-2">
                            <h3 className="text-xl font-bold">{profile.firstName} {profile.lastName}</h3>

                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-sm">
                                <div className="flex items-center gap-2 font-semibold text-emerald-400">
                                    {rankIcon ? (
                                        <img src={rankIcon} alt={profile.rank?.name} className="w-6 h-6 object-contain" />
                                    ) : (
                                        <FontAwesomeIcon icon={faAward} className="text-amber-500" />
                                    )}
                                    <span>{profile.rank?.name ?? 'Brak stopnia'}</span>
                                </div>

                                {profile.idNumber && (
                                    <div className="flex items-center gap-1.5 text-gray-400 font-mono text-xs bg-gray-900/60 border border-gray-700/50 px-2.5 py-1 rounded">
                                        <FontAwesomeIcon icon={faIdCard} />
                                        <span>ID: {profile.idNumber}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {canViewBusinesses && <UpcomingEventsCard />}
        </div>
    );
};