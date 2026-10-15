import { apiClient } from '@/shared/api/api-client';
import { Product } from '@/features/products/products.service';

export interface UnknownScan {
  id: string;
  rawValue: string;
  format: string | null;
  createdAt: string;
}

export const fetchUnknownScans = async () => {
  const { data } = await apiClient.get<{ data: UnknownScan[] }>('/scans/unknown');
  return data.data;
};

export const classifyScan = async (id: string, payload: { action: string; productId?: string }) => {
  const { data } = await apiClient.patch(`/scans/${id}/classification`, payload);
  return data;
};

// Reutilizamos la búsqueda de productos para vincular
export const searchProductsForScan = async (q: string) => {
  const { data } = await apiClient.get<{ data: Product[] }>('/products', { params: { q, limit: 10 } });
  return data.data;
};