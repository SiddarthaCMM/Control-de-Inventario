import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchVehicles, fetchVehicleById, createVehicle, saleVehicle, returnVehicle } from './vehicles.service';
import { notifications } from '@mantine/notifications';

export const useVehicles = (params: { q?: string; status?: string; page?: number }) => {
  return useQuery({
    queryKey: ['vehicles', params],
    queryFn: () => fetchVehicles({ ...params, limit: 10 }),
  });
};

export const useVehicle = (id: string) => {
  return useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => fetchVehicleById(id),
    enabled: !!id,
  });
};

export const useCreateVehicle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      notifications.show({ title: 'Éxito', message: 'Motocicleta registrada', color: 'green' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo registrar', color: 'red' });
    }
  });
};

export const useSaleVehicle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => saleVehicle(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['vehicle'] });
      notifications.show({ title: 'Venta registrada', message: 'La motocicleta ha sido vendida', color: 'blue' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo registrar la venta', color: 'red' });
    }
  });
};

export const useReturnVehicle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => returnVehicle(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['vehicle'] });
      notifications.show({ title: 'Devolución registrada', message: 'La motocicleta ha sido devuelta', color: 'orange' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo registrar la devolución', color: 'red' });
    }
  });
};