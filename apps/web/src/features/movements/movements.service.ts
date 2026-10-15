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

export interface Movement {
  id: string;
  type: string;
  quantity: number;
  reason: string | null;
  stockBefore: number;
  stockAfter: number;
  actorType: string;
  actorId: string;
  occurredAt: string;
  product: { name: string; sku: string } | null;
}

export const fetchMovements = async (params: { type?: string; page?: number; limit?: number }) => {
  const { data } = await apiClient.get<{ data: Movement[]; meta: any }>('/movements', { params });
  return data;
};

export interface Location {
  id: string;
  name: string;
  code: string;
}

export const fetchLocations = async () => {
  const { data } = await apiClient.get<Location[]>('/locations');
  return data;
};

export const adjustStock = async (payload: any, idempotencyKey: string) => {
  const { data } = await apiClient.post('/movements/adjust', payload, {
    headers: { 'Idempotency-Key': idempotencyKey }
  });
  return data;
};

export const transferStock = async (payload: any, idempotencyKey: string) => {
  const { data } = await apiClient.post('/movements/transfer', payload, {
    headers: { 'Idempotency-Key': idempotencyKey }
  });
  return data;
};