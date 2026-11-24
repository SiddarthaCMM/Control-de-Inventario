import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Paso 13: ThrottlerGuard que cuenta por dispositivo de servicio.
 *
 * - Peticiones de un dispositivo (Authorization: Device ...): el contador es el
 *   id del dispositivo, así el backend de soporte tiene su propio cupo y no lo
 *   comparte con otros clientes que salgan por la misma IP.
 * - Cualquier otra petición (usuarios web, rutas públicas): se cuenta por IP,
 *   igual que antes.
 *
 * Debe registrarse DESPUÉS de UnifiedAuthGuard: este es quien deja
 * `request.user = { type: 'DEVICE', id, scopes }`.
 */
@Injectable()
export class DeviceThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const actor = req.user;
    if (actor?.type === 'DEVICE' && actor.id) {
      return `device:${actor.id}`;
    }
    return req.ip;
  }
}