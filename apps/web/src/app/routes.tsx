import { RouteObject } from 'react-router-dom';
import DashboardPage from '@/features/dashboard/DashboardPage';
import LoginPage from '@/features/auth/LoginPage';
import ProtectedRoute from '@/features/auth/ProtectedRoute';
import AppLayout from './AppLayout';
import ProductsListPage from '@/features/products/ProductsListPage';
import UsersListPage from '@/features/users/UsersListPage';
import MovementFormPage from '@/features/movements/MovementFormPage';
import VehiclesListPage from '@/features/vehicles/VehiclesListPage';
import VehicleFormPage from '@/features/vehicles/VehicleFormPage';
import VehicleDetailPage from '@/features/vehicles/VehicleDetailPage';
import ProductFormPage from '@/features/products/ProductFormPage';
import MovementsHistoryPage from '@/features/movements/MovementsHistoryPage';
import DevicesPage from '@/features/devices/DevicesPage';
import WarrantyPage from '@/features/warranty/WarrantyPage';
import ProductDetailPage from '@/features/products/ProductDetailPage';
import ProductLabelsPage from '@/features/products/ProductLabelsPage';
import AdvancedDashboardPage from '@/features/dashboard/AdvancedDashboardPage';
import CatalogsPage from '@/features/catalogs/CatalogsPage';
import ImportsPage from '@/features/imports/ImportsPage';
import UnknownScansPage from '@/features/scans/UnknownScansPage';
import AuditPage from '@/features/audit/AuditPage';
import ScanRulesPage from '@/features/scan-rules/ScanRulesPage';
import LocationsPage from '@/features/locations/LocationsPage';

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
      { path: 'products', element: <ProductsListPage /> },
      { path: 'users', element: <UsersListPage /> },
      { path: 'movements/new', element: <MovementFormPage /> },
      { path: 'products/:id', element: <ProductDetailPage /> },
      { path: 'products/:id/labels', element: <ProductLabelsPage /> },
      { path: 'vehicles', element: <VehiclesListPage /> },
      { path: 'vehicles/new', element: <VehicleFormPage /> },
      { path: 'vehicles/:id', element: <VehicleDetailPage /> },
      { path: 'products', element: <ProductsListPage /> },
      { path: 'products/new', element: <ProductFormPage /> },
      { path: 'products/:id/edit', element: <ProductFormPage /> },
      { path: 'movements', element: <MovementsHistoryPage /> },
      { path: 'devices', element: <DevicesPage /> },
      { path: 'warranty', element: <WarrantyPage /> },
      { path: 'dashboard/advanced', element: <AdvancedDashboardPage /> },
      { path: 'catalogs', element: <CatalogsPage /> },
      { path: 'imports', element: <ImportsPage /> },
      { path: 'scans/unknown', element: <UnknownScansPage /> },
      { path: 'audit', element: <AuditPage /> },
      { path: 'scan-rules', element: <ScanRulesPage /> },
      { path: 'locations', element: <LocationsPage /> },
    ],
  },
];