import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchLocations, createLocation, updateLocation, inactivateLocation } from './locations.service';
import { notifications } from '@mantine/notifications';

export const useLocations = () => useQuery({ queryKey: ['locations'], queryFn: fetchLocations });

export const useCreateLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); notifications.show({ title: 'Ubicación creada', message: 'Éxito', color: 'green' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo crear', color: 'red' })
  });
};

export const useUpdateLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: any }) => updateLocation(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); notifications.show({ title: 'Ubicación actualizada', message: 'Éxito', color: 'blue' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo actualizar', color: 'red' })
  });
};

export const useInactivateLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inactivateLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); notifications.show({ title: 'Ubicación inactivada', message: 'Éxito', color: 'orange' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo inactivar', color: 'red' })
  });
};