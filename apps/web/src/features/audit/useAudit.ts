import { useQuery } from '@tanstack/react-query';
import { fetchAuditLogs } from './audit.service';

export const useAuditLogs = (params: { action?: string; entity?: string; page?: number }) => {
  return useQuery({
    queryKey: ['audit', params],
    queryFn: () => fetchAuditLogs({ ...params, limit: 15 }),
  });
};