import { Router, Request, Response } from 'express';
import { Role } from '../models/Role';
import { Character } from '../models/Character';
import { isAuthenticated } from '../middleware/auth';
import { logEvent, actorFrom } from '../utils/logger';

const router = Router();

router.get('/ranks', isAuthenticated, async (_req: Request, res: Response) => {
    try {
        const ranks = await Role.find({ type: 'rank' }).select('_id name type icon').lean();
        res.json(ranks);
    } catch (error) {
        console.error('[GET /roles/ranks] Błąd podczas pobierania stopni:', error);
        res.status(500).json({ message: 'Błąd podczas pobierania listy stopni' });
    }
});

router.get('/', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            return res.status(403).json({ message: 'Brak uprawnień do przeglądania pełnej listy ról' });
        }

        const roles = await Role.find().lean();
        res.json(roles);
    } catch (error) {
        console.error('[GET /roles] Błąd podczas pobierania ról:', error);
        res.status(500).json({ message: 'Błąd podczas pobierania ról' });
    }
});

router.post('/', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            return res.status(403).json({ message: 'Brak uprawnień do zarządzania rolami' });
        }

        const { name, type, icon, permissions } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'Nazwa roli jest wymagana' });
        }

        const newRole = new Role({
            name: name.trim(),
            type: type || 'role',
            icon: icon || null,
            permissions: permissions || {},
        });

        await newRole.save();

        void logEvent({
            category: 'roles',
            action: 'role.create',
            message: `Utworzono rolę "${newRole.name}"`,
            ...actorFrom(req),
            level: 'info',
            actorDiscordId: actorFrom(req).actorDiscordId,
            actorName: actorFrom(req).actorName,
            meta: { roleId: newRole._id.toString() }
        });

        res.status(201).json(newRole);
    } catch (error) {
        console.error('[POST /roles] Błąd podczas tworzenia roli:', error);
        res.status(500).json({ message: 'Błąd podczas tworzenia roli' });
    }
});

router.post('/assign', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            void logEvent({
                category: 'roles',
                level: 'warn',
                action: 'role.assign.denied',
                message: 'Odmowa dostępu: nadawanie ról',
                ...actorFrom(req)
            });
            return res.status(403).json({ message: 'Brak uprawnień do nadawania ról' });
        }

        const { characterId, roleId } = req.body;

        const character = await Character.findByIdAndUpdate(
            characterId,
            { $addToSet: { roles: roleId } },
            { new: true }
        ).populate('roles');

        if (!character) {
            return res.status(404).json({ message: 'Postać nie została znaleziona' });
        }

        const assignedRole = await Role.findById(roleId).select('name').lean();
        void logEvent({
            category: 'roles',
            action: 'role.assign',
            message: `Nadano rolę „${assignedRole?.name ?? roleId}” postaci ${character.firstName} ${character.lastName}`,
            ...actorFrom(req),
            meta: { characterId, roleId }
        });

        res.json(character);
    } catch (error) {
        console.error('[POST /roles/assign] Błąd podczas przypisywania roli:', error);
        res.status(500).json({ message: 'Błąd serwera podczas przypisywania roli' });
    }
});

router.post('/revoke', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            return res.status(403).json({ message: 'Brak uprawnień do odbierania ról' });
        }

        const { characterId, roleId } = req.body;

        const character = await Character.findByIdAndUpdate(
            characterId,
            { $pull: { roles: roleId } },
            { new: true }
        ).populate('roles');

        if (!character) {
            return res.status(404).json({ message: 'Postać nie została znaleziona' });
        }

        const revokedRole = await Role.findById(roleId).select('name').lean();
        void logEvent({
            category: 'roles',
            action: 'role.revoke',
            message: `Odebrano rolę „${revokedRole?.name ?? roleId}” postaci ${character.firstName} ${character.lastName}`,
            ...actorFrom(req),
            meta: { characterId, roleId }
        });

        res.json(character);
    } catch (error) {
        console.error('[POST /roles/revoke] Błąd podczas odbierania roli:', error);
        res.status(500).json({ message: 'Błąd serwera podczas odbierania roli' });
    }
});

router.put('/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            return res.status(403).json({ message: 'Brak uprawnień do edycji ról' });
        }

        const { name, type, icon, permissions } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'Nazwa roli jest wymagana' });
        }

        const updatedRole = await Role.findByIdAndUpdate(
            req.params.id,
            {
                name: name.trim(),
                type: type || 'role',
                icon: icon || null,
                permissions: permissions || {},
            },
            { new: true }
        );

        if (!updatedRole) {
            return res.status(404).json({ message: 'Nie znaleziono wskazanej roli' });
        }

        void logEvent({
            category: 'roles',
            action: 'role.update',
            message: `Zaktualizowano rolę „${updatedRole.name}”`,
            ...actorFrom(req),
            meta: { roleId: updatedRole._id }
        });

        res.json(updatedRole);
    } catch (error) {
        console.error('[PUT /roles/:id] Błąd podczas edycji roli:', error);
        res.status(500).json({ message: 'Błąd podczas aktualizacji roli' });
    }
});

router.delete('/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
        const userPermissions = (req.session as any)?.activeCharacter?.permissions
            || (req as any).user?.permissions;

        const hasAdminAccess = Boolean(userPermissions?.hasAdminAccess || userPermissions?.canManageRoles);

        if (!hasAdminAccess) {
            return res.status(403).json({ message: 'Brak uprawnień do usuwania ról' });
        }

        const deletedRole = await Role.findByIdAndDelete(req.params.id);

        if (!deletedRole) {
            return res.status(404).json({ message: 'Nie znaleziono pozycji do usunięcia' });
        }

        void logEvent({
            category: 'roles',
            action: 'role.delete',
            message: `Usunięto rolę „${deletedRole.name}”`,
            ...actorFrom(req),
            meta: { roleId: deletedRole._id }
        });

        res.json({ message: 'Pomyślnie usunięto pozycję' });
    } catch (error) {
        console.error('[DELETE /roles/:id] Błąd podczas usuwania roli:', error);
        res.status(500).json({ message: 'Błąd podczas usuwania roli' });
    }
});

export default router;