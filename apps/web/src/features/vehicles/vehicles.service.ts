import { apiClient } from '@/shared/api/api-client';

export interface VehicleEvent {
  id: string;
  type: string;
  reason: string | null;
  occurredAt: string;
}

export interface Vehicle {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  status: string;
  locationId: string;
  soldAt: string | null;
  customerName: string | null;
  customerPhone: string | null;
  events: VehicleEvent[];
  modelStock?: number;
}

export const fetchVehicles = async (params: { q?: string; status?: string; page?: number; limit?: number }) => {
  const { data } = await apiClient.get<{ data: Vehicle[]; meta: any }>('/vehicles', { params });
  return data;
};

export const fetchVehicleById = async (id: string) => {
  const { data } = await apiClient.get<Vehicle>(`/vehicles/${id}`);
  return data;
};

export const createVehicle = async (payload: { vin: string; brand: string; model: string; year: number; color?: string }) => {
  const { data } = await apiClient.post('/vehicles', payload);
  return data;
};

export const saleVehicle = async (id: string, payload: { warrantyMonths: number; customerName?: string; customerPhone?: string; coverage?: string }) => {
  const { data } = await apiClient.post(`/vehicles/${id}/sale`, payload);
  return data;
};

export const returnVehicle = async (id: string, payload: { reason: string }) => {
  const { data } = await apiClient.post(`/vehicles/${id}/return`, payload);
  return data;
};