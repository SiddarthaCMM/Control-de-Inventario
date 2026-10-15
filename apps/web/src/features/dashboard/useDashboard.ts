import { useQuery } from '@tanstack/react-query';
import { fetchSummary } from './dashboard.service';
import { fetchAdvancedSummary } from './dashboard.service';

export const useSummary = () => {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchSummary,
    // Refrescar automáticamente cada 60 segundos
    refetchInterval: 60000, 
  });
};

export const useAdvancedSummary = (params: { from?: string; to?: string; categoryId?: string; locationId?: string }) => {
  return useQuery({
    queryKey: ['dashboard', 'advanced', params],
    queryFn: () => fetchAdvancedSummary(params),
  });
};