import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchScanRules, createScanRule, updateScanRule, deleteScanRule, testScanRule } from './scan-rules.service';
import { notifications } from '@mantine/notifications';

export const useScanRules = () => useQuery({ queryKey: ['scan-rules'], queryFn: fetchScanRules });

export const useCreateScanRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createScanRule,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['scan-rules'] }); notifications.show({ title: 'Regla creada', message: 'La regla se guardó correctamente', color: 'green' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo crear', color: 'red' })
  });
};

export const useUpdateScanRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: any }) => updateScanRule(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['scan-rules'] }); notifications.show({ title: 'Regla actualizada', message: 'La regla se actualizó correctamente', color: 'blue' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo actualizar', color: 'red' })
  });
};

export const useDeleteScanRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteScanRule,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['scan-rules'] }); notifications.show({ title: 'Regla eliminada', message: 'La regla se eliminó correctamente', color: 'red' }); },
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'No se pudo eliminar', color: 'red' })
  });
};

export const useTestScanRule = () => {
  return useMutation({
    mutationFn: testScanRule,
    onError: (e: any) => notifications.show({ title: 'Error', message: e.response?.data?.message || 'Error al probar la regla', color: 'red' })
  });
};