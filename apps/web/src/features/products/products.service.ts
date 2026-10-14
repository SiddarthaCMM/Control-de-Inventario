import { apiClient } from '@/shared/api/api-client';

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  partNumber: string | null;
  status: string;
  category: { id: string; name: string };
  codes: { id: string; value: string }[];
  stock: { quantity: number }[];
}

export interface PaginatedProducts {
  data: Product[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export const fetchProducts = async (params: { q?: string; page?: number; limit?: number; status?: string | null }) => {
  // Si status es "" o null, no lo enviamos para que el backend traiga todos
  const { data } = await apiClient.get<PaginatedProducts>('/products', { 
    params: {
      q: params.q,
      page: params.page,
      limit: params.limit,
      status: params.status || undefined
    } 
  });
  return data;
};

export const fetchCategories = async () => {
  const { data } = await apiClient.get('/categories');
  return data;
};