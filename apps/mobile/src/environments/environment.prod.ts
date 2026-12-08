export const environment = {
  production: true,
  // API de Inventario en Render (el APK usa ESTE archivo). Se puede cambiar en Ajustes.
  apiUrl: 'https://omnidesk-inventario.onrender.com',
  // Render (plan gratuito) duerme el servicio: la primera petición puede tardar ~50 s.
  requestTimeoutMs: 70000,
  requestPollingMs: 8000,
  renewalWindowDays: 7,
};
