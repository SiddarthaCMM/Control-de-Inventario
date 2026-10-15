import { apiClient } from '@/shared/api/api-client';

export interface Location {
  id: string;
  name: string;
  type: string;
  code: string;
  status: string;
  parentId: string | null;
}

export const fetchLocations = async () => {
  const { data } = await apiClient.get<Location[]>('/locations');
  return data;
};

export const createLocation = async (payload: { name: string; type: string; code: string; parentId?: string }) => {
  const { data } = await apiClient.post('/locations', payload);
  return data;
};

export const updateLocation = async (id: string, payload: Partial<{ name: string; type: string; code: string; parentId?: string }>) => {
  const { data } = await apiClient.patch(`/locations/${id}`, payload);
  return data;
};

export const inactivateLocation = async (id: string) => {
  const { data } = await apiClient.patch(`/locations/${id}/inactivate`);
  return data;
};