import { Injectable, NestInterceptor, ExecutionContext, CallHandler, ConflictException } from '@nestjs/common';
import { Observable, lastValueFrom } from 'rxjs';
import { IdempotencyService } from './idempotency.service';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private idempotencyService: IdempotencyService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const idempotencyKey = request.headers['idempotency-key'];

    // Si no hay llave, la petición es normal
    if (!idempotencyKey) {
      return next.handle();
    }

    const actor = request.user || { id: 'anonymous' };
    const actorId = actor.id;
    const operation = `${request.method}:${request.path}`;
    const requestHash = this.idempotencyService.hashRequest(request.body);

    // 1. Buscamos si ya existe una respuesta guardada
    const existing = await this.idempotencyService.getResponse(idempotencyKey, actorId, operation);

    if (existing) {
      // Si el cuerpo no coincide, lanzamos error de conflicto
      if (existing.requestHash !== requestHash) {
        throw new ConflictException('Idempotency-Key repetida con cuerpo distinto');
      }
      
      // Si todo coincide, devolvemos la respuesta original
      response.status(existing.responseStatus);
      response.setHeader('Idempotent-Replay', 'true');
      return new Observable(subscriber => {
        subscriber.next(existing.responseBody);
        subscriber.complete();
      });
    }

    // 2. Si no existe, dejamos que la petición continúe
    const result$ = next.handle();
    
    // Esperamos a que la petición termine para guardar el resultado
    const data = await lastValueFrom(result$);
    
    const resourceId = data?.id || data?.data?.id;
    await this.idempotencyService.saveResponse(
      idempotencyKey,
      actorId,
      operation,
      requestHash,
      response.statusCode,
      data,
      resourceId
    );

    // Devolvemos la respuesta obtenida
    return new Observable(subscriber => {
      subscriber.next(data);
      subscriber.complete();
    });
  }
}