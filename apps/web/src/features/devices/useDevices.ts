import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchDeviceRequests, fetchDevices, approveDevice, rejectDevice, revokeDevice } from './devices.service';
import { notifications } from '@mantine/notifications';

export const useDeviceRequests = () => {
  return useQuery({ queryKey: ['device-requests'], queryFn: fetchDeviceRequests });
};

export const useDevices = () => {
  return useQuery({ queryKey: ['devices'], queryFn: fetchDevices });
};

export const useApproveDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, scopes }: { id: string; scopes: string[] }) => approveDevice(id, { scopes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      notifications.show({ title: 'Aprobado', message: 'Dispositivo aprobado con éxito', color: 'green' });
    },
    onError: (error: any) => notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo aprobar', color: 'red' })
  });
};

export const useRejectDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectDevice(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      notifications.show({ title: 'Rechazado', message: 'Solicitud rechazada', color: 'orange' });
    },
    onError: (error: any) => notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo rechazar', color: 'red' })
  });
};

export const useRevokeDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => revokeDevice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      notifications.show({ title: 'Revocado', message: 'Dispositivo revocado', color: 'red' });
    },
    onError: (error: any) => notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo revocar', color: 'red' })
  });
};