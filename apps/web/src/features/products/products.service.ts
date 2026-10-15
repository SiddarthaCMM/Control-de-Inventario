import { apiClient } from '@/shared/api/api-client';

export interface ProductCode {
  id: string;
  value: string;
  format?: string | null;
  kind?: string | null;
}

export interface ProductStockLocation {
  quantity: number;
  location: { name: string; code: string };
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  partNumber: string | null;
  categoryId: string;
  description?: string | null;
  status: string;
  minStock?: number | null;
  cost?: number | string | null;
  price?: number | string | null;
  warrantyMonths?: number | null;
  category: { id: string; name: string };
  codes: ProductCode[];
  stock: ProductStockLocation[]; // <--- Actualizado
}

export interface PaginatedProducts {
  data: Product[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export const fetchProducts = async (params: { q?: string; page?: number; limit?: number; status?: string | null; compatibleWith?: string; year?: number }) => {
  const { data } = await apiClient.get<PaginatedProducts>('/products', { 
    params: {
      q: params.q,
      page: params.page,
      limit: params.limit,
      status: params.status || undefined,
      compatibleWith: params.compatibleWith || undefined,
      year: params.year
    } 
  });
  return data;
};

export const fetchCategories = async () => {
  const { data } = await apiClient.get('/categories');
  return data;
};

export interface ProductInput {
  sku: string;
  name: string;
  brand?: string;
  partNumber?: string;
  categoryId: string;
  description?: string;
  minStock?: number;
  cost?: number;
  price?: number;
  warrantyMonths?: number;
  codes: { value: string; format?: string; isPrimary?: boolean }[];
}

export const fetchProductById = async (id: string) => {
  const { data } = await apiClient.get<Product>(`/products/${id}`);
  return data;
};

export const createProduct = async (payload: ProductInput) => {
  const { data } = await apiClient.post('/products', payload);
  return data;
};

export const updateProduct = async (id: string, payload: Partial<ProductInput>) => {
  const { data } = await apiClient.patch(`/products/${id}`, payload);
  return data;
};

export const setProductCompatibility = async (productId: string, modelIds: string[]) => {
  const { data } = await apiClient.put(`/products/${productId}/compatibility`, { modelIds });
  return data;
};