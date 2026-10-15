import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createMovement } from './movements.service';
import { notifications } from '@mantine/notifications';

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