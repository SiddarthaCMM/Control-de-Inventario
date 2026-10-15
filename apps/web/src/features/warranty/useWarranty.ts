import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWarrantyByVin, fetchClaims, resolveClaim } from './warranty.service';
import { notifications } from '@mantine/notifications';

export const useWarrantySearch = (vin: string) => {
  return useQuery({
    queryKey: ['warranty', vin],
    queryFn: () => fetchWarrantyByVin(vin),
    enabled: vin.length === 17, // Solo busca si el VIN tiene 17 caracteres
  });
};

export const useClaims = (status?: string) => {
  return useQuery({
    queryKey: ['claims', status],
    queryFn: () => fetchClaims(status),
  });
};

export const useResolveClaim = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => resolveClaim(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      notifications.show({ title: 'Reclamo actualizado', message: 'El reclamo ha sido procesado', color: 'blue' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo actualizar', color: 'red' });
    }
  });
};