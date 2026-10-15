import { apiClient } from '@/shared/api/api-client';

export interface WarrantyStatus {
  status: string;
  startDate: string | null;
  expiresAt: string | null;
  daysRemaining: number | null;
  coverage: string | null;
  voidedReason: string | null;
  openClaims: number;
  customer: { customerName: string | null; customerPhone: string | null } | null;
}

export interface Claim {
  id: string;
  description: string;
  status: string;
  resolution: string | null;
  openedAt: string;
  unit: { vin: string; brand: string; model: string } | null;
}

export const fetchWarrantyByVin = async (vin: string) => {
  // Buscamos la moto por VIN y luego su garantía
  const { data: vehicle } = await apiClient.get(`/vehicles/by-vin/${vin}`);
  const { data: warranty } = await apiClient.get<WarrantyStatus>(`/vehicles/${vehicle.id}/warranty`);
  return { vehicle, warranty };
};

export const fetchClaims = async (status?: string) => {
  const { data } = await apiClient.get<{ data: Claim[] }>('/warranty/claims', { params: { status } });
  return data.data;
};

export const resolveClaim = async (id: string, payload: { status: string; resolution?: string }) => {
  const { data } = await apiClient.patch(`/warranty/claims/${id}`, payload);
  return data;
};