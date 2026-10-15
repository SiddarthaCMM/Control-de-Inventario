import { apiClient } from '@/shared/api/api-client';
import { Product } from '@/features/products/products.service';

export const searchProductsForMovement = async (q: string) => {
  const { data } = await apiClient.get<{ data: Product[] }>('/products', { params: { q, limit: 10 } });
  return data.data;
};

export const createMovement = async (payload: any, idempotencyKey: string) => {
  const { data } = await apiClient.post('/movements', payload, {
    headers: { 'Idempotency-Key': idempotencyKey }
  });
  return data;
};