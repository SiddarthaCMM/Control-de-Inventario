import { apiClient } from '@/shared/api/api-client';

export interface DeviceRequest {
  id: string;
  deviceName: string;
  responsibleName: string;
  note: string | null;
  status: string;
  createdAt: string;
}

export interface Device {
  id: string;
  name: string;
  responsibleName: string;
  scopes: string[];
  status: string;
  credentialExpiresAt: string;
  lastSeenAt: string | null;
}

export const fetchDeviceRequests = async () => {
  const { data } = await apiClient.get<{ data: DeviceRequest[] }>('/devices/requests');
  return data.data;
};

export const fetchDevices = async () => {
  const { data } = await apiClient.get<{ data: Device[] }>('/devices');
  return data.data;
};

export const fetchDevicePhoto = async (id: string) => {
  const response = await apiClient.get(`/devices/requests/${id}/photo`, { responseType: 'blob' });
  return URL.createObjectURL(response.data);
};

export const approveDevice = async (id: string, payload: { scopes: string[] }) => {
  const { data } = await apiClient.patch(`/devices/requests/${id}/approval`, { decision: 'APPROVE', ...payload });
  return data;
};

export const rejectDevice = async (id: string, reason: string) => {
  const { data } = await apiClient.patch(`/devices/requests/${id}/approval`, { decision: 'REJECT', rejectionReason: reason });
  return data;
};

export const revokeDevice = async (id: string) => {
  const { data } = await apiClient.patch(`/devices/${id}/revoke`);
  return data;
};