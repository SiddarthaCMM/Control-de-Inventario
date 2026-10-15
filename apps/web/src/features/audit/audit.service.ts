import { apiClient } from '@/shared/api/api-client';

export interface AuditLog {
  id: string;
  actorType: string;
  actorId: string;
  action: string;
  entity: string;
  entityId: string | null;
  summary: any;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export const fetchAuditLogs = async (params: { action?: string; entity?: string; page?: number; limit?: number }) => {
  const { data } = await apiClient.get<{ data: AuditLog[]; meta: any }>('/audit', { params });
  return data;
};