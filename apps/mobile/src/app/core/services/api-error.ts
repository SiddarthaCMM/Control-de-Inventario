// Traduce el formato de error común {statusCode, code, message, details?, requestId}
// a mensajes comprensibles en español.

export interface ApiError {
  isApiError?: boolean;
  status: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

export function toApiError(err: unknown): ApiError {
  const anyErr = err as ApiError & {
    isAxiosError?: boolean;
    response?: { status?: number; data?: any };
  };
  if (anyErr && anyErr.isApiError) return anyErr;

  if (anyErr && anyErr.isAxiosError) {
    const status = anyErr.response?.status ?? 0;
    const rawData = anyErr.response?.data;
    // Por si el error viene envuelto: {success: false, error: {...}}
    const data =
      rawData &&
      typeof rawData === 'object' &&
      (rawData as { success?: unknown }).success === false
        ? ((rawData as { error?: unknown }).error ?? rawData)
        : rawData;
    if (data && typeof data === 'object' && 'code' in data) {
      return {
        isApiError: true,
        status: data.statusCode ?? status,
        code: String(data.code ?? 'INTERNAL_ERROR'),
        message: String(data.message ?? 'Error del servidor'),
        details: data.details,
        requestId: data.requestId,
      };
    }
    if (status === 0 && (anyErr as { code?: string }).code === 'ECONNABORTED') {
      return {
        isApiError: true,
        status: 0,
        code: 'TIMEOUT',
        message: 'El servidor tardó demasiado en responder',
      };
    }
    if (status === 0) {
      return {
        isApiError: true,
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Sin conexión con el servidor',
      };
    }
    return {
      isApiError: true,
      status,
      code: `HTTP_${status}`,
      message: `Error HTTP ${status}`,
    };
  }

  const raw = (err as Error)?.message;
  return {
    isApiError: true,
    status: 0,
    code: 'UNEXPECTED',
    message: raw || 'Error inesperado en la aplicación.',
  };
}

const MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Los datos enviados no son válidos. Revisa la información.',
  UNAUTHENTICATED:
    'El dispositivo no está autenticado. Vuelve a solicitar acceso.',
  CREDENTIAL_EXPIRED: 'La credencial de este dispositivo expiró.',
  DEVICE_REVOKED:
    'El acceso de este dispositivo fue revocado por un administrador.',
  FORBIDDEN: 'Este dispositivo no tiene el permiso necesario para esa acción.',
  NOT_FOUND: 'No se encontró el elemento solicitado.',
  CONFLICT:
    'Conflicto: ya existe un elemento igual o el estado no permite la operación.',
  INSUFFICIENT_STOCK: 'Existencias insuficientes para la salida.',
  RATE_LIMITED: 'Demasiadas peticiones seguidas. Espera unos segundos.',
  NETWORK_ERROR:
    'Sin conexión con el servidor. Verifica la URL, que la API esté activa y tu red.',
  INTERNAL_ERROR: 'Error interno del servidor. Inténtalo más tarde.',
  TIMEOUT:
    'El servidor tardó en responder (puede estar despertando). Intenta de nuevo en unos segundos.',
};

export function apiErrorMessage(err: unknown): string {
  const e = toApiError(err);
  if (e.code === 'INSUFFICIENT_STOCK') {
    const available = (e.details as { available?: number } | undefined)
      ?.available;
    return typeof available === 'number'
      ? `Existencias insuficientes. Disponibles: ${available}.`
      : MESSAGES['INSUFFICIENT_STOCK'];
  }
  return MESSAGES[e.code] ?? e.message ?? 'Ocurrió un error inesperado.';
}
