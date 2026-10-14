import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMovementDto } from './dto/create-movement.dto';
import { ApiException } from '../common/exceptions/api-exception';

@Injectable()
export class MovementsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateMovementDto, actor: { id: string; type: string }) {
    const locationId = dto.locationId || (await this.prisma.location.findFirst({ where: { code: 'MAIN' } }))?.id;
    if (!locationId) throw new NotFoundException('Ubicación no encontrada');

    return this.prisma.$transaction(async (tx) => {
      // 1. Bloquear y leer el stock actual (SELECT FOR UPDATE implícito en transacción)
      let stockLevel = await tx.stockLevel.findUnique({
        where: { productId_locationId: { productId: dto.productId, locationId } }
      });

      const stockBefore = stockLevel?.quantity || 0;
      let stockAfter = stockBefore;

      if (dto.type === 'ENTRY') {
        stockAfter = stockBefore + dto.quantity;
      } else if (dto.type === 'EXIT') {
        if (stockBefore < dto.quantity) {
          throw new ApiException(422, 'INSUFFICIENT_STOCK', 'Existencias insuficientes', { available: stockBefore });
        }
        stockAfter = stockBefore - dto.quantity;
      }

      // 2. Actualizar el stock (upsert para crear si no existe)
      stockLevel = await tx.stockLevel.upsert({
        where: { productId_locationId: { productId: dto.productId, locationId } },
        create: { productId: dto.productId, locationId, quantity: stockAfter },
        update: { quantity: stockAfter }
      });

      // 3. Registrar el movimiento
      const movement = await tx.movement.create({
        data: {
          productId: dto.productId,
          locationId,
          type: dto.type,
          quantity: dto.quantity,
          reason: dto.reason,
          stockBefore,
          stockAfter,
          actorType: actor.type,
          actorId: actor.id,
        }
      });

      return movement;
    });
  }

  async findAll(params: { productId?: string; type?: string; page?: number; limit?: number }) {
    const { productId, type, page = 1, limit = 20 } = params;
    const where = {
      AND: [
        productId ? { productId } : {},
        type ? { type } : {},
      ]
    };

    const [data, total] = await Promise.all([
      this.prisma.movement.findMany({
        where,
        include: { product: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { occurredAt: 'desc' }
      }),
      this.prisma.movement.count({ where })
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const movement = await this.prisma.movement.findUnique({
      where: { id },
      include: { product: true }
    });
    if (!movement) throw new NotFoundException('Movimiento no encontrado');
    return movement;
  }

  async getProductStock(productId: string) {
    const stock = await this.prisma.stockLevel.findMany({
      where: { productId },
      include: { location: true }
    });
    const total = stock.reduce((sum, s) => sum + s.quantity, 0);
    return { productId, total, locations: stock };
  }
}