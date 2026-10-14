import { useQuery } from '@tanstack/react-query';
import { fetchProducts, fetchCategories } from './products.service';

export const useProducts = (params: { q?: string; page?: number; limit?: number; status?: string | null }) => {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });
};