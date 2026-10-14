import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { createHash } from 'crypto';

@Injectable()
export class IdempotencyService {
  constructor(private prisma: PrismaService) {}

  hashRequest(body: any): string {
    return createHash('sha256').update(JSON.stringify(body || {})).digest('hex');
  }

  async getResponse(key: string, actorId: string, operation: string) {
    return this.prisma.idempotencyKey.findUnique({
      where: {
        key_actorId_operation: { key, actorId, operation }
      }
    });
  }

  async saveResponse(
    key: string, 
    actorId: string, 
    operation: string, 
    requestHash: string, 
    responseStatus: number, 
    responseBody: any, 
    resourceId?: string
  ) {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 48); // Expira en 48 horas

    return this.prisma.idempotencyKey.create({
      data: {
        key,
        actorId,
        operation,
        requestHash,
        responseStatus,
        responseBody,
        resourceId,
        expiresAt
      }
    });
  }

  // Limpieza simple de claves expiradas (se puede llamar con un cron job)
  async cleanExpiredKeys() {
    return this.prisma.idempotencyKey.deleteMany({
      where: { expiresAt: { lt: new Date() } }
    });
  }
}