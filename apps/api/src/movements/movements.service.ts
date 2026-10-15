import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMovementDto } from './dto/create-movement.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { TransferStockDto } from './dto/transfer-stock.dto';
import { ApiException } from '../common/exceptions/api-exception';
import { BusinessRulesService } from '../business-rules/business-rules.service';
import { AlertsService } from '../alerts/alerts.service'
import { randomUUID } from 'crypto';

@Injectable()
export class MovementsService {
  constructor(
    private prisma: PrismaService,
    private rulesService: BusinessRulesService,
    private alertsService: AlertsService
  ) {}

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
      
      // Verificar si el stock quedó bajo
      const product = await tx.product.findUnique({ where: { id: dto.productId } });
      // Cambiamos la condición para validar que product exista y tenga minStock
      if (product && product.minStock !== null && stockAfter <= product.minStock) {
        await this.alertsService.createAlert(
          'LOW_STOCK', 
          `Stock bajo: ${product.name} (${stockAfter} unidades)`,
          dto.productId
        );
      }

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


  async adjust(dto: AdjustStockDto, actor: { id: string; type: string; role?: string }) {
    let locationId = dto.locationId;
    if (!locationId) {
      const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
      if (!mainLocation) throw new NotFoundException('Ubicación MAIN no encontrada');
      locationId = mainLocation.id;
    }

    if (dto.delta === undefined && dto.newQuantity === undefined) {
      throw new BadRequestException('Debe enviar delta o newQuantity');
    }

    // Lógica de API-24: Verificar umbral de aprobación
    if (actor.role !== 'SUPERADMIN' && actor.role !== 'ADMIN') {
      const threshold = await this.rulesService.getThreshold('ADJUSTMENT_APPROVAL_THRESHOLD');
      const changeAmount = dto.delta !== undefined ? Math.abs(dto.delta) : 999999;
      
      if (changeAmount > threshold) {
        const approval = await this.prisma.pendingApproval.create({
          data: {
            entityType: 'MOVEMENT',
            payload: { ...dto, locationId, type: 'ADJUSTMENT' },
            status: 'PENDING',
            requestedById: actor.id,
          }
        });
        return { message: 'Ajuste pendiente de aprobación', approvalId: approval.id };
      }
    }

    // Si es admin o no pasa el umbral, aplica directo
    return this.applyAdjustment(dto, locationId, actor);
  }

    // Extraemos la lógica real a un método separado para poder llamarlo desde las aprobaciones
  async applyAdjustment(dto: AdjustStockDto, locationId: string, actor: { id: string; type: string; role?: string }) {
    return this.prisma.$transaction(async (tx) => {
      const stockLevel = await tx.stockLevel.findUnique({
        where: { productId_locationId: { productId: dto.productId, locationId } }
      });

      const stockBefore = stockLevel?.quantity || 0;
      let stockAfter = stockBefore;

      if (dto.newQuantity !== undefined) {
        stockAfter = dto.newQuantity;
      } else if (dto.delta !== undefined) {
        stockAfter = stockBefore + dto.delta;
      }

      if (stockAfter < 0) {
        throw new ApiException(422, 'INSUFFICIENT_STOCK', 'El ajuste dejaría stock negativo', { available: stockBefore });
      }

      await tx.stockLevel.upsert({
        where: { productId_locationId: { productId: dto.productId, locationId } },
        create: { productId: dto.productId, locationId, quantity: stockAfter },
        update: { quantity: stockAfter }
      });

      return tx.movement.create({
        data: {
          productId: dto.productId,
          locationId,
          type: 'ADJUSTMENT',
          quantity: Math.abs(stockAfter - stockBefore),
          reason: dto.reason,
          stockBefore,
          stockAfter,
          actorType: actor.type,
          actorId: actor.id,
        }
      });
    });
  }

  async transfer(dto: TransferStockDto, actor: { id: string; type: string }) {
    if (dto.fromLocationId === dto.toLocationId) {
      throw new BadRequestException('El origen y el destino no pueden ser la misma ubicación');
    }

    const transferId = randomUUID(); // ID para enlazar los dos movimientos

    return this.prisma.$transaction(async (tx) => {
      // 1. Salida en origen
      const originStock = await tx.stockLevel.findUnique({
        where: { productId_locationId: { productId: dto.productId, locationId: dto.fromLocationId } }
      });
      const originStockBefore = originStock?.quantity || 0;
      
      if (originStockBefore < dto.quantity) {
        throw new ApiException(422, 'INSUFFICIENT_STOCK', 'Existencias insuficientes en el origen', { available: originStockBefore });
      }
      const originStockAfter = originStockBefore - dto.quantity;

      await tx.stockLevel.upsert({
        where: { productId_locationId: { productId: dto.productId, locationId: dto.fromLocationId } },
        create: { productId: dto.productId, locationId: dto.fromLocationId, quantity: originStockAfter },
        update: { quantity: originStockAfter }
      });

      await tx.movement.create({
        data: {
          productId: dto.productId, locationId: dto.fromLocationId, type: 'TRANSFER',
          quantity: dto.quantity, reason: dto.reason, stockBefore: originStockBefore, stockAfter: originStockAfter,
          actorType: actor.type, actorId: actor.id, transferId
        }
      });

      // 2. Entrada en destino
      const destStock = await tx.stockLevel.findUnique({
        where: { productId_locationId: { productId: dto.productId, locationId: dto.toLocationId } }
      });
      const destStockBefore = destStock?.quantity || 0;
      const destStockAfter = destStockBefore + dto.quantity;

      await tx.stockLevel.upsert({
        where: { productId_locationId: { productId: dto.productId, locationId: dto.toLocationId } },
        create: { productId: dto.productId, locationId: dto.toLocationId, quantity: destStockAfter },
        update: { quantity: destStockAfter }
      });

      return tx.movement.create({
        data: {
          productId: dto.productId, locationId: dto.toLocationId, type: 'TRANSFER',
          quantity: dto.quantity, reason: dto.reason, stockBefore: destStockBefore, stockAfter: destStockAfter,
          actorType: actor.type, actorId: actor.id, transferId
        }
      });
    });
  }
}