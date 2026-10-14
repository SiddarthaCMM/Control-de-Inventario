import { RouteObject } from 'react-router-dom';
import DashboardPage from '@/features/dashboard/DashboardPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <DashboardPage />,
  },
];