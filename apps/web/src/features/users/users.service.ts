import { apiClient } from '@/shared/api/api-client';

export interface User {
  id: string;
  email: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
}

export const fetchUsers = async () => {
  const { data } = await apiClient.get<User[]>('/users');
  return data;
};

export const createUser = async (payload: { email: string; password: string; role?: string }) => {
  const { data } = await apiClient.post('/users', payload);
  return data;
};

export const updateUser = async (id: string, payload: { email?: string; role?: string; status?: string }) => {
  const { data } = await apiClient.patch(`/users/${id}`, payload);
  return data;
};

export const updateUserStatus = async (id: string, status: string) => {
  const { data } = await apiClient.patch(`/users/${id}/status`, { status });
  return data;
};

export const resetUserPassword = async (id: string, newPassword: string) => {
  const { data } = await apiClient.patch(`/users/${id}/reset-password`, { newPassword });
  return data;
};