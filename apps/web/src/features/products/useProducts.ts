import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchProducts, fetchCategories } from './products.service';
import { useMutation } from '@tanstack/react-query';
import { createProduct, updateProduct, fetchProductById, ProductInput } from './products.service';
import { notifications } from '@mantine/notifications';
import { setProductCompatibility } from './products.service';

export const useProducts = (params: { q?: string; page?: number; limit?: number; status?: string | null; compatibleWith?: string; year?: number }) => {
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

export const useProduct = (id: string) => {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProductById(id),
    enabled: !!id,
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProductInput) => createProduct(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      notifications.show({ title: 'Éxito', message: 'Producto creado correctamente', color: 'green' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo crear', color: 'red' });
    }
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProductInput> }) => updateProduct(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      notifications.show({ title: 'Éxito', message: 'Producto actualizado', color: 'blue' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo actualizar', color: 'red' });
    }
  });
};

export const useSetCompatibility = () => {
  return useMutation({
    mutationFn: ({ productId, modelIds }: { productId: string; modelIds: string[] }) => 
      setProductCompatibility(productId, modelIds),
  });
};