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

export interface AdvancedSummary {
  inventory: {
    estimatedValue: number;
    categoryDistribution: Record<string, number>;
    brandDistribution: Record<string, number>;
    topMovedProducts: { product: { id: string; name: string; sku: string } | null; movements: number }[];
    deadStockCount: number;
  };
  vehicles: {
    inStockByModel: { model: string; _count: { _all: number } }[];
    salesInPeriod: number;
    openClaims: number;
    expiringWarranties: number;
  };
  trends: {
    current: number;
    previous: number;
    variationPercentage: number;
  };
}

export const fetchAdvancedSummary = async (params: { from?: string; to?: string; categoryId?: string; locationId?: string }) => {
  const { data } = await apiClient.get<AdvancedSummary>('/dashboard/advanced', { params });
  return data;
};