/** Alcances que se pueden asignar a un dispositivo (app móvil o backend de Soporte). */
export const DEVICE_SCOPES = [
  'SCAN',
  'PRODUCT_READ',
  'HISTORY_READ',
  'VEHICLE_READ',
  'WARRANTY_READ',
  'CUSTOMER_DATA_READ',
  'VEHICLE_MODEL_READ',
  'WARRANTY_CLAIM',
  'MOVEMENT_ENTRY',
  'MOVEMENT_EXIT',
  'MOVEMENT_TRANSFER',
  // Contrato v2.0: altas desde el backend de Soporte.
  'VEHICLE_CREATE',
  'VEHICLE_SALE',
  'PRODUCT_CREATE',
];
