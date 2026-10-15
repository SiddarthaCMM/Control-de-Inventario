import { apiClient } from '@/shared/api/api-client';

export interface Alert {
  id: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  referenceId: string | null;
}

export const fetchAlerts = async (params?: { isRead?: boolean }) => {
  const { data } = await apiClient.get<Alert[]>('/alerts', { params });
  return data;
};

export const fetchUnreadCount = async () => {
  const { data } = await apiClient.get<{ count: number }>('/alerts/unread-count');
  return data.count;
};

export const markAlertAsRead = async (id: string) => {
  const { data } = await apiClient.patch(`/alerts/${id}/read`);
  return data;
};