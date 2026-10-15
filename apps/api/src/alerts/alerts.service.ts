import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  // Método genérico para crear alertas sin duplicar las que ya están sin leer
  async createAlert(type: string, message: string, referenceId?: string) {
    const existing = await this.prisma.alert.findFirst({
      where: { type, referenceId, isRead: false }
    });
    if (existing) return existing;

    return this.prisma.alert.create({
      data: { type, message, referenceId }
    });
  }

  async findAll(params: { type?: string; isRead?: boolean }) {
    const { type, isRead } = params;
    return this.prisma.alert.findMany({
      where: {
        type: type || undefined,
        isRead: isRead === undefined ? undefined : isRead
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getUnreadCount() {
    const count = await this.prisma.alert.count({ where: { isRead: false } });
    return { count };
  }

  async markAsRead(id: string, userId: string) {
    return this.prisma.alert.update({
      where: { id },
      data: { isRead: true, readAt: new Date(), readById: userId }
    });
  }
}