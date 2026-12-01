import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

// VIN: 17 caracteres sin I, O ni Q. Se oculta en el log (contrato con Soporte: mensajes sin VIN).
const VIN_PATTERN = /\b[A-HJ-NPR-Z0-9]{17}\b/gi;

/**
 * Registra cada petición al terminar: método, ruta (sin VIN), estado, latencia, X-Request-Id y quién llama.
 * Se ejecuta como middleware (antes que los guards), así que también registra los 401/403.
 * Nunca registra cabeceras de autenticación ni cuerpos.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = Date.now();
  res.on('finish', () => {
    const requestId = (req.headers['x-request-id'] as string | undefined) ?? '-';
    const caller = (req.headers['x-caller'] as string | undefined) ?? '-';
    const path = req.originalUrl.split('?')[0].replace(VIN_PATTERN, ':vin');
    const line = `${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms requestId=${requestId} caller=${caller}`;
    if (res.statusCode >= 500) logger.error(line);
    else if (res.statusCode >= 400) logger.warn(line);
    else logger.log(line);
  });
  next();
}
