import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async createLog(data: {
    actorType: string;
    actorId: string;
    action: string;
    entity: string;
    entityId?: string;
    summary?: any;
    ip?: string;
    userAgent?: string;
  }) {
    // Limpiar el summary de contraseñas o tokens antes de guardar
    if (data.summary && typeof data.summary === 'object') {
      const sanitized = { ...data.summary };
      delete sanitized.password;
      delete sanitized.newPassword;
      delete sanitized.token;
      delete sanitized.requestSecret;
      delete sanitized.credential;
      data.summary = sanitized;
    }

    return this.prisma.auditLog.create({ data });
  }

  async findAll(params: { actorId?: string; action?: string; entity?: string; page?: number; limit?: number }) {
    const { actorId, action, entity, page = 1, limit = 20 } = params;
    const where = {
      AND: [
        actorId ? { actorId } : {},
        action ? { action } : {},
        entity ? { entity: { contains: entity } } : {},
      ]
    };

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }
      }),
      this.prisma.auditLog.count({ where })
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}