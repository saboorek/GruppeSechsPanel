import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AppLayout } from '../component/layout/AppLayout';

// Pages
import { Login } from '../pages/login';
import { NoAuth } from '../pages/noAuth';
import { Dashboard } from '../pages/dashboard.tsx';
import { RolesPage } from '../pages/admin/RolesPage.tsx';
import { CharactersPage } from '../pages/admin/CharactersPage.tsx';
import { LogsPage } from "../pages/admin/LogsPage.tsx";
import { SettingsPage } from '../pages/admin/SettingsPage.tsx';
import { BusinessesPage } from '../pages/business/BusinessesPage.tsx';
import { BusinessDetailPage } from '../pages/business/BusinessDetailPage.tsx';

export const router = createBrowserRouter([
    {
        path: '/',
        element: <Navigate to="/dashboard" replace />,
    },
    {
        path: '/login',
        element: <Login />,
    },
    {
        path: '/no-auth',
        element: <NoAuth />,
    },
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    { path: '/dashboard',  element: <Dashboard /> },
                    { path: '/admin/roles', element: <RolesPage /> },
                    { path: '/admin/profiles', element: <CharactersPage /> },
                    { path: '/admin/logs', element: <LogsPage /> },
                    { path: '/admin/settings', element: <SettingsPage /> },
                    { path: '/businesses', element: <BusinessesPage /> },
                    { path: '/businesses/:id', element: <BusinessDetailPage /> },
                ],
            },
        ],
    },
]);