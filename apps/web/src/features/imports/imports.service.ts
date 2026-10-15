import { apiClient } from '@/shared/api/api-client';

export const importData = async (file: File, type: 'products' | 'vehicles', mode: 'dry-run' | 'commit') => {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await apiClient.post(`/${type}/import?mode=${mode}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const exportData = async (type: 'products' | 'movements') => {
  const response = await apiClient.get(`/${type}/export`, {
    responseType: 'blob',
  });
  
  // Crear URL del blob y disparar descarga
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${type}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};