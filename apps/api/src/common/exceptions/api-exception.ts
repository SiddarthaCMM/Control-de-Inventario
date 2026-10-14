import { HttpException } from '@nestjs/common';

export class ApiException extends HttpException {
  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: any,
  ) {
    super({ statusCode, code, message, details }, statusCode);
  }
}