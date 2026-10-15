import { useQuery } from '@tanstack/react-query';
import { fetchSummary } from './dashboard.service';

export const useSummary = () => {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchSummary,
    // Refrescar automáticamente cada 60 segundos
    refetchInterval: 60000, 
  });
};