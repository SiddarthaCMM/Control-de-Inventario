import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto'; 
import { Request, Response } from 'express';

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    // Reemplaza uuidv4() por randomUUID()
    const requestId = (req.headers['x-request-id'] as string) || randomUUID();
    
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-Id', requestId);

    return next.handle();
  }
}