import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchCategoriesAdmin, createCategory, updateCategory, fetchVehicleModels, createVehicleModel, updateVehicleModel } from './catalogs.service';
import { notifications } from '@mantine/notifications';

export const useCategoriesAdmin = () => useQuery({ queryKey: ['categories'], queryFn: fetchCategoriesAdmin });

export const useCreateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); notifications.show({ title: 'Éxito', message: 'Categoría creada', color: 'green' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'Error al crear', color: 'red' })
  });
};

export const useUpdateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string, name: string }) => updateCategory(id, name),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); notifications.show({ title: 'Éxito', message: 'Categoría actualizada', color: 'blue' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'Error al actualizar', color: 'red' })
  });
};

export const useVehicleModels = () => useQuery({ queryKey: ['vehicle-models'], queryFn: fetchVehicleModels });

export const useCreateVehicleModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createVehicleModel,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['vehicle-models'] }); notifications.show({ title: 'Éxito', message: 'Modelo creado', color: 'green' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'Error al crear', color: 'red' })
  });
};

export const useUpdateVehicleModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: any }) => updateVehicleModel(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['vehicle-models'] }); notifications.show({ title: 'Éxito', message: 'Modelo actualizado', color: 'blue' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'Error al actualizar', color: 'red' })
  });
};