import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    // Solo auditar peticiones que modifiquen datos
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      return next.handle();
    }

    // Ignorar logins/refreshes para no llenar el log de ruido de auth (opcional)
    if (request.path.includes('/auth/refresh')) {
      return next.handle();
    }

    return next.handle().pipe(
      tap(async (responseData) => {
        try {
          const actor = request.user || { id: 'anonymous', type: 'PUBLIC' };
          const entityId = responseData?.id || responseData?.data?.id || (request.params?.id || null);

          await this.auditService.createLog({
            actorType: actor.type || 'USER',
            actorId: actor.id || 'UNKNOWN',
            action: method,
            entity: request.path,
            entityId,
            summary: request.body || null,
            ip: request.ip,
            userAgent: request.headers['user-agent']
          });
        } catch (e) {
          console.error('Error al guardar auditoría', e);
        }
      })
    );
  }
}