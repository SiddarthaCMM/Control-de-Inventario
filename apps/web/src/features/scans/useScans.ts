import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchUnknownScans, classifyScan } from './scans.service';
import { notifications } from '@mantine/notifications';

export const useUnknownScans = () => {
  return useQuery({ queryKey: ['scans', 'unknown'], queryFn: fetchUnknownScans });
};

export const useClassifyScan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => classifyScan(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans', 'unknown'] });
      notifications.show({ title: 'Clasificado', message: 'El código ha sido procesado.', color: 'green' });
    },
    onError: (error: any) => {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo clasificar', color: 'red' });
    }
  });
};