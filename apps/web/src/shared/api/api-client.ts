import axios from 'axios';

// Configuración base de Axios usando variables de entorno
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para añadir el token en futuras peticiones (WEB-02)
apiClient.interceptors.request.use((config) => {
  // const token = getToken(); 
  // if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});