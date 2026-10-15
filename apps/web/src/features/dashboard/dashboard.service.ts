import { apiClient } from '@/shared/api/api-client';

export interface DashboardSummary {
  totalProducts: number;
  outOfStockCount: number;
  lowStockCount: number;
  lowStockProducts: { productId: string; stock: number; minStock: number }[];
  recentMovements: {
    id: string;
    type: string;
    quantity: number;
    stockBefore: number;
    stockAfter: number;
    occurredAt: string;
    product: { name: string; sku: string } | null;
  }[];
  movementsByDay: { type: string; count: number; totalQuantity: number }[];
}

export const fetchSummary = async () => {
  const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary');
  return data;
};