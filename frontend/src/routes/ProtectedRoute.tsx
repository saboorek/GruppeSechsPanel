import { Navigate, Outlet } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { useCharacter } from '../context/CharacterContext';
import { CharacterSelectModal } from '../component/ui/CharacterSelectModal';
import { BootGate } from '../component/layout/BootGate';

export const ProtectedRoute = () => {
    const { loading, isAuth, authorized, user } = useSession();
    const { selectedCharacter } = useCharacter();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center text-white">
                Ładowanie...
            </div>
        );
    }

    if (!isAuth) {
        return <Navigate to="/login" replace />;
    }

    if (!authorized) {
        return <Navigate to="/no-auth" replace />;
    }

    return (
        <BootGate userId={user?.id ?? 'anon'}>
            {!selectedCharacter && <CharacterSelectModal />}
            <Outlet />
        </BootGate>
    );
};