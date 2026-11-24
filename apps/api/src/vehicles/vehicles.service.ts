import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { SaleVehicleDto } from './dto/sale-vehicle.dto';
import { ReturnVehicleDto } from './dto/return-vehicle.dto';
import { TransferVehicleDto } from './dto/transfer-vehicle.dto';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateVehicleDto, actor: { id: string; type: string }) {
    const vin = dto.vin.toUpperCase().trim();
    
    // Verificar si el VIN ya existe como código de producto (regla de API-30)
    const existingProductCode = await this.prisma.productCode.findUnique({ where: { value: vin } });
    if (existingProductCode) throw new ConflictException('El VIN no puede coincidir con un código de producto existente');

    // Obtener ubicación MAIN por defecto
    const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (!mainLocation) throw new BadRequestException('No existe la ubicación MAIN');

    return this.prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicleUnit.create({
        data: {
          vin,
          brand: dto.brand,
          model: dto.model,
          year: dto.year,
          color: dto.color,
          locationId: mainLocation.id,
          status: 'IN_STOCK',
        }
      });

      await tx.vehicleEvent.create({
        data: {
          unitId: vehicle.id,
          type: 'ENTRY',
          locationId: mainLocation.id,
          actorType: actor.type,
          actorId: actor.id,
        }
      });

      return vehicle;
    });
  }

  async findAll(params: { q?: string; status?: string; page?: number; limit?: number }) {
    const { q, status, page = 1, limit = 20 } = params;
    
    // Agregamos el tipo Prisma.VehicleUnitWhereInput aquí:
    const where: Prisma.VehicleUnitWhereInput = {
      AND: [
        q ? { OR: [
          { vin: { contains: q, mode: 'insensitive' } },
          { brand: { contains: q, mode: 'insensitive' } },
          { model: { contains: q, mode: 'insensitive' } },
        ]} : {},
        status ? { status } : {},
      ]
    };

    const [data, total] = await Promise.all([
      this.prisma.vehicleUnit.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { receivedAt: 'desc' }
      }),
      this.prisma.vehicleUnit.count({ where })
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, actor: any) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({
      where: { id },
      include: { events: { orderBy: { occurredAt: 'desc' } } }
    });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');

    // Desestructuramos para separar los campos sensibles
    const { customerName, customerPhone, ...safeVehicle } = vehicle;

    // Regla de API-30: ocultar datos del cliente si no tiene permiso
    const canSeeCustomerData = 
      (actor.type === 'DEVICE' && actor.scopes.includes('CUSTOMER_DATA_READ')) ||
      (actor.type === 'USER' && ['SUPERADMIN', 'ADMIN'].includes(actor.role));

    const result = canSeeCustomerData 
      ? { ...safeVehicle, customerName, customerPhone } 
      : safeVehicle;

    // Calcular existencias del modelo (unidades IN_STOCK de la misma marca y modelo)
    const modelStock = await this.prisma.vehicleUnit.count({
      where: { brand: vehicle.brand, model: vehicle.model, status: 'IN_STOCK' }
    });

    return { ...result, modelStock };
  }

  async findByVin(vin: string, actor: any) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({
      where: { vin: vin.toUpperCase().trim() },
      include: { events: { orderBy: { occurredAt: 'desc' }, take: 5 } }
    });
    if (!vehicle) throw new NotFoundException('VIN no registrado');
    
    return this.findOne(vehicle.id, actor);
  }

  async sale(id: string, dto: SaleVehicleDto, actor: { id: string; type: string }) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    if (vehicle.status === 'SOLD') throw new ConflictException('La motocicleta ya está vendida');

    const soldAt = dto.soldAt ? new Date(dto.soldAt) : new Date();

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vehicleUnit.update({
        where: { id },
        data: {
          status: 'SOLD',
          soldAt,
          warrantyStartDate: soldAt,
          warrantyMonths: dto.warrantyMonths,
          coverage: dto.coverage,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
        }
      });

      await tx.vehicleEvent.create({
        data: {
          unitId: id,
          type: 'SALE',
          actorType: actor.type,
          actorId: actor.id,
          occurredAt: soldAt,
        }
      });

      return updated;
    });
  }

  async returnVehicle(id: string, dto: ReturnVehicleDto, actor: { id: string; type: string }) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    if (vehicle.status !== 'SOLD') throw new ConflictException('Solo se pueden devolver motocicletas vendidas');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vehicleUnit.update({
        where: { id },
        data: { status: 'RETURNED' }
      });

      await tx.vehicleEvent.create({
        data: {
          unitId: id,
          type: 'RETURN',
          actorType: actor.type,
          actorId: actor.id,
          reason: dto.reason,
        }
      });

      return updated;
    });
  }

  async findEvents(id: string) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    return this.prisma.vehicleEvent.findMany({
      where: { unitId: id },
      orderBy: { occurredAt: 'desc' }
    });
  }

  async transferLocation(id: string, dto: TransferVehicleDto, actor: { id: string; type: string }) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    if (vehicle.locationId === dto.toLocationId) throw new ConflictException('La moto ya está en esa ubicación');

    const transferId = randomUUID();

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vehicleUnit.update({
        where: { id },
        data: { locationId: dto.toLocationId }
      });

      await tx.vehicleEvent.create({
        data: {
          unitId: id,
          type: 'TRANSFER',
          locationId: dto.toLocationId,
          actorType: actor.type,
          actorId: actor.id,
          reason: dto.reason,
          transferId
        }
      });

      return updated;
    });
  }
}