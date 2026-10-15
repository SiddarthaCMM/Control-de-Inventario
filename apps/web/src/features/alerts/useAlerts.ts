import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAlerts, fetchUnreadCount, markAlertAsRead } from './alerts.service';

export const useUnreadAlertsCount = () => {
  return useQuery({
    queryKey: ['alerts', 'unread-count'],
    queryFn: fetchUnreadCount,
    refetchInterval: 30000, // Consultar cada 30 segundos
  });
};

export const useAlerts = (isRead?: boolean) => {
  return useQuery({
    queryKey: ['alerts', { isRead }],
    queryFn: () => fetchAlerts({ isRead }),
  });
};

export const useMarkAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markAlertAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
};