import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Error interno del servidor';
    let details: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      
      if (typeof res === 'object' && res !== null) {
        const resObj = res as any;
        code = resObj.code || (status === 400 ? 'VALIDATION_ERROR' : 'ERROR');
        message = resObj.message || exception.message;
        details = resObj.details || (Array.isArray(resObj.message) ? resObj.message : null);
      } else {
        message = res as string;
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
    }

    // No exponer detalles internos en errores 500
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      details = undefined;
    }

    response.status(status).json({
      statusCode: status,
      code,
      message,
      details,
      requestId: request.headers['x-request-id'] || null,
    });
  }
}