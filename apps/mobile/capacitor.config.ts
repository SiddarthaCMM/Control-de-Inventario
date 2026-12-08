import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.omnidesk.scannerinventario',
  appName: 'Scanner Inventario',
  webDir: 'www',
  server: {
    // La app se sirve desde http://localhost: ese origen debe estar en CORS_ORIGINS de la API.
    androidScheme: 'http',
  },
};

export default config;
