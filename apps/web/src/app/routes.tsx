import { RouteObject } from 'react-router-dom';
import DashboardPage from '@/features/dashboard/DashboardPage';
import LoginPage from '@/features/auth/LoginPage';
import ProtectedRoute from '@/features/auth/ProtectedRoute';
import AppLayout from './AppLayout';
import ProductsListPage from '@/features/products/ProductsListPage';
import UsersListPage from '@/features/users/UsersListPage';
import MovementFormPage from '@/features/movements/MovementFormPage';

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'products', element: <ProductsListPage /> },
      { path: 'products', element: <ProductsListPage /> },
      { path: 'users', element: <UsersListPage /> },
      { path: 'products', element: <ProductsListPage /> },
      { path: 'users', element: <UsersListPage /> },
      { path: 'movements/new', element: <MovementFormPage /> },
    ],
  },
];