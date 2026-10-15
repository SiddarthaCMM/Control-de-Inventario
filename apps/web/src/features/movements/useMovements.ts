import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createMovement } from './movements.service';
import { notifications } from '@mantine/notifications';
import { useQuery } from '@tanstack/react-query';
import { fetchMovements } from './movements.service';
import { fetchLocations, adjustStock, transferStock } from './movements.service';

export const useCreateMovement = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: any; idempotencyKey: string }) => 
      createMovement(payload, idempotencyKey),
    onSuccess: (data) => {
      // Invalidar queries para que el listado de productos y dashboard se actualicen
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['movements'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      
      notifications.show({
        title: 'Movimiento registrado',
        message: `Stock actualizado correctamente. Stock actual: ${data.stockAfter} unidades.`,
        color: 'green',
      });
    },
    onError: (error: any) => {
      const apiError = error.response?.data;
      let message = 'Ocurrió un error al registrar el movimiento.';
      
      if (apiError?.code === 'INSUFFICIENT_STOCK') {
        message = `Existencias insuficientes. Solo hay ${apiError.details.available} unidades disponibles.`;
      } else if (apiError?.message) {
        message = apiError.message;
      }
      
      notifications.show({ title: 'Error', message, color: 'red' });
    }
  });
};

export const useMovements = (params: { type?: string; page?: number }) => {
  return useQuery({
    queryKey: ['movements', params],
    queryFn: () => fetchMovements({ ...params, limit: 15 }),
  });
};

export const useLocations = () => {
  return useQuery({ queryKey: ['locations'], queryFn: fetchLocations });
};

export const useAdjustStock = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: any; idempotencyKey: string }) => adjustStock(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['movements'] });
      notifications.show({ title: 'Ajuste registrado', message: 'Stock ajustado correctamente.', color: 'orange' });
    },
    onError: (error: any) => {
      const apiError = error.response?.data;
      notifications.show({ title: 'Error', message: apiError?.message || 'No se pudo ajustar el stock.', color: 'red' });
    }
  });
};

export const useTransferStock = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: any; idempotencyKey: string }) => transferStock(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['movements'] });
      notifications.show({ title: 'Transferencia exitosa', message: 'Stock movido de ubicación.', color: 'blue' });
    },
    onError: (error: any) => {
      const apiError = error.response?.data;
      notifications.show({ title: 'Error', message: apiError?.message || 'No se pudo transferir.', color: 'red' });
    }
  });
};