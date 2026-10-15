import { apiClient } from '@/shared/api/api-client';

export interface Category {
  id: string;
  name: string;
  status: string;
}

export interface VehicleModel {
  id: string;
  brand: string;
  model: string;
  yearFrom: number | null;
  yearTo: number | null;
  engineCc: number | null;
  status: string;
}

// Categorías
export const fetchCategoriesAdmin = async () => {
  const { data } = await apiClient.get<Category[]>('/categories');
  return data;
};

export const createCategory = async (name: string) => {
  const { data } = await apiClient.post('/categories', { name });
  return data;
};

export const updateCategory = async (id: string, name: string) => {
  const { data } = await apiClient.patch(`/categories/${id}`, { name });
  return data;
};

// Modelos de Moto
export const fetchVehicleModels = async () => {
  const { data } = await apiClient.get<VehicleModel[]>('/vehicle-models');
  return data;
};

export const createVehicleModel = async (payload: Omit<VehicleModel, 'id' | 'status'>) => {
  const { data } = await apiClient.post('/vehicle-models', payload);
  return data;
};

export const updateVehicleModel = async (id: string, payload: Partial<Omit<VehicleModel, 'id' | 'status'>>) => {
  const { data } = await apiClient.patch(`/vehicle-models/${id}`, payload);
  return data;
};