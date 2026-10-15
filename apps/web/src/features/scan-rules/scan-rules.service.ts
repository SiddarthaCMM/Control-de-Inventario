import { apiClient } from '@/shared/api/api-client';

export interface ScanRule {
  id: string;
  name: string;
  matchType: string; // EXACT, PREFIX, REGEX, JSON_PATH, URL_PATTERN
  pattern: string;
  extraction?: string | null;
  targetKind: string; // PRODUCT, VEHICLE, LOCATION, LOT, STRUCTURED, IGNORE
  order: number;
  enabled: boolean;
}

export const fetchScanRules = async () => {
  const { data } = await apiClient.get<ScanRule[]>('/scan-rules');
  return data;
};

export const createScanRule = async (payload: Omit<ScanRule, 'id'>) => {
  const { data } = await apiClient.post('/scan-rules', payload);
  return data;
};

export const updateScanRule = async (id: string, payload: Partial<ScanRule>) => {
  const { data } = await apiClient.patch(`/scan-rules/${id}`, payload);
  return data;
};

export const deleteScanRule = async (id: string) => {
  const { data } = await apiClient.delete(`/scan-rules/${id}`);
  return data;
};

export const testScanRule = async (payload: { matchType: string; pattern: string; extraction?: string; value: string }) => {
  const { data } = await apiClient.post('/scan-rules/test', payload);
  return data;
};