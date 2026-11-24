
import * as Joi from 'joi';

/**
 * Paso 13: CORS_ORIGINS debe ser una lista de orígenes exactos separados por coma.
 * Se rechaza "*" y cualquier valor que no sea un origen (protocolo + host[:puerto]),
 * porque el navegador compara el origen como cadena exacta.
 */
function validateCorsOrigins(value: string): string {
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('define al menos un origen');
  }

  for (const origin of origins) {
    if (origin.includes('*')) {
      throw new Error(`no se permiten comodines ("${origin}"); lista los orígenes exactos`);
    }

    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`"${origin}" no es una URL válida`);
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error(
        `"${origin}" debe ser un origen exacto (ej. https://soporte.ejemplo.com), sin ruta ni "/" final`,
      );
    }
  }

  return value;
}

export default Joi.object({
  PORT: Joi.number().port().default(3000),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().required(),

  CORS_ORIGINS: Joi.string().required().custom(validateCorsOrigins, 'orígenes CORS'),

  // Paso 13: límite de peticiones. Ventana en ms; límite por IP (usuarios web)
  // y límite por dispositivo de servicio (p. ej. el backend de soporte).
  THROTTLE_TTL_MS: Joi.number().integer().min(1000).default(60000),
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),
  THROTTLE_DEVICE_LIMIT: Joi.number().integer().min(1).default(600),

  SUPERADMIN_EMAIL: Joi.string().email().required(),

  SUPERADMIN_PASSWORD: Joi.string().min(8).required(),
});
