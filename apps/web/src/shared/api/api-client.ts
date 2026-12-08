import axios from 'axios';
import { useAuthStore } from '@/features/auth/authStore';

// Configuración base de Axios usando variables de entorno
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 60000, // Render (plan gratuito) tarda ~40 s en despertar la API
  withCredentials: true, // MUY IMPORTANTE: permite enviar/recibir cookies (refresh_token)
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor de petición: agrega el token
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Variable para evitar múltiples refreshes simultáneos
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value: any) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Interceptor de respuesta: maneja errores 401 y refresca el token
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Si el error no es 401 o ya intentamos refrescar, rechazamos
    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Si ya estamos refrescando, ponemos la petición en cola
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Intentamos refrescar el token (la cookie va automáticamente)
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {}, { withCredentials: true });
      const newToken = response.data.accessToken;
      
      // Actualizamos el store
      useAuthStore.getState().setAuth(newToken, useAuthStore.getState().user!);
      
      // Procesamos la cola de peticiones pendientes
      processQueue(null, newToken);
      
      // Reintentamos la petición original
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      // Si el refresh falla, cerramos sesión
      processQueue(refreshError, null);
      useAuthStore.getState().clearAuth();
      window.location.href = '/login'; // Redirigimos a login
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// Helper para normalizar errores (ApiError)
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details: any;
  requestId: string | null;
}

export const handleApiError = (error: any): ApiError => {
  if (axios.isAxiosError(error) && error.response) {
    return {
      status: error.response.status,
      code: error.response.data.code || 'ERROR',
      message: error.response.data.message || 'Ocurrió un error',
      details: error.response.data.details || null,
      requestId: error.response.data.requestId || null,
    };
  }
  return {
    status: 0,
    code: 'NETWORK',
    message: 'Error de red o servidor no disponible',
    details: null,
    requestId: null,
  };
};