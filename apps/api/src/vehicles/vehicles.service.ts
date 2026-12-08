import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { SaleVehicleDto } from './dto/sale-vehicle.dto';
import { ReturnVehicleDto } from './dto/return-vehicle.dto';
import { TransferVehicleDto } from './dto/transfer-vehicle.dto';
import { ChangeOwnerDto } from './dto/change-owner.dto';
import { CustomerDto } from './dto/customer.dto';
import { Customer, Prisma, VehicleUnit } from '@prisma/client';
import { randomUUID } from 'crypto';

type Actor = { id: string; type: string };
type Tx = Prisma.TransactionClient;

/** Quién puede ver los datos del dueño (API-30, contrato v2.0). */
export function canSeeCustomerData(actor: any): boolean {
  return (
    (actor?.type === 'DEVICE' && Array.isArray(actor.scopes) && actor.scopes.includes('CUSTOMER_DATA_READ')) ||
    (actor?.type === 'USER' && ['SUPERADMIN', 'ADMIN'].includes(actor.role))
  );
}

const CUSTOMER_FIELDS = {
  id: true,
  name: true,
  phone: true,
  email: true,
  address: true,
  city: true,
  state: true,
  postalCode: true,
} as const;

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateVehicleDto, actor: Actor) {
    const vin = dto.vin.toUpperCase().trim();

    // Mensaje claro en vez del error de unicidad de la base.
    const existingVin = await this.prisma.vehicleUnit.findUnique({ where: { vin } });
    if (existingVin) throw new ConflictException('El VIN ya está registrado');
    if (dto.sale) this.assertSingleOwnerInput(dto.sale);
    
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

      // Alta de una moto que ya tiene dueño: se registra la venta en la misma transacción.
      if (dto.sale) return this.applySale(tx, vehicle, dto.sale, actor);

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
    const { customerName, customerPhone, customerId, ...safeVehicle } = vehicle;

    // Regla de API-30: ocultar datos del cliente si no tiene permiso
    let result: Record<string, unknown> = safeVehicle;
    if (canSeeCustomerData(actor)) {
      const customer = customerId
        ? await this.prisma.customer.findUnique({ where: { id: customerId }, select: CUSTOMER_FIELDS })
        : null;
      result = { ...safeVehicle, customerName, customerPhone, customer };
    }

    // Calcular existencias del modelo (unidades IN_STOCK de la misma marca y modelo)
    const modelStock = await this.prisma.vehicleUnit.count({
      where: { brand: vehicle.brand, model: vehicle.model, status: 'IN_STOCK' }
    });

    return { ...result, modelStock } as typeof safeVehicle & { modelStock: number } & Record<string, unknown>;
  }

  async findByVin(vin: string, actor: any) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({
      where: { vin: vin.toUpperCase().trim() },
      include: { events: { orderBy: { occurredAt: 'desc' }, take: 5 } }
    });
    if (!vehicle) throw new NotFoundException('VIN no registrado');
    
    return this.findOne(vehicle.id, actor);
  }

  async sale(id: string, dto: SaleVehicleDto, actor: Actor) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    if (vehicle.status === 'SOLD') throw new ConflictException('La motocicleta ya está vendida');
    this.assertSingleOwnerInput(dto);

    return this.prisma.$transaction((tx) => this.applySale(tx, vehicle, dto, actor));
  }

  /** Marca la moto como vendida, con su garantía y, si viene, su dueño. Debe correr dentro de una transacción. */
  private async applySale(tx: Tx, vehicle: VehicleUnit, dto: SaleVehicleDto, actor: Actor) {
    const soldAt = dto.soldAt ? new Date(dto.soldAt) : new Date();

    const updated = await tx.vehicleUnit.update({
      where: { id: vehicle.id },
      data: {
        status: 'SOLD',
        soldAt,
        warrantyStartDate: soldAt,
        warrantyMonths: dto.warrantyMonths,
        coverage: dto.coverage,
      }
    });

    await tx.vehicleEvent.create({
      data: {
        unitId: vehicle.id,
        type: 'SALE',
        actorType: actor.type,
        actorId: actor.id,
        occurredAt: soldAt,
      }
    });

    const legacy = dto.customerName ? { name: dto.customerName, phone: dto.customerPhone } : undefined;
    const customer = await this.resolveCustomer(tx, dto.customerId, dto.customer ?? legacy);
    if (!customer) return updated;

    return this.assignOwner(tx, vehicle.id, customer, 'SALE', soldAt, actor);
  }

  /** Cambio de dueño de una moto ya vendida (p. ej. reventa entre particulares). */
  async changeOwner(id: string, dto: ChangeOwnerDto, actor: Actor) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    if (vehicle.status !== 'SOLD') {
      throw new ConflictException('Solo se cambia el dueño de una motocicleta vendida; registra primero la venta');
    }
    this.assertSingleOwnerInput(dto);
    if (!dto.customerId && !dto.customer) throw new BadRequestException('Indica customerId o customer');

    const startedAt = dto.startedAt ? new Date(dto.startedAt) : new Date();

    return this.prisma.$transaction(async (tx) => {
      const customer = await this.resolveCustomer(tx, dto.customerId, dto.customer);
      return this.assignOwner(tx, id, customer!, 'OWNER_CHANGE', startedAt, actor);
    });
  }

  /** Historial de dueños, del actual al más antiguo. Solo con CUSTOMER_DATA_READ o ADMIN (lo exige el controlador). */
  async findOwners(id: string) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id }, select: { id: true } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');

    const ownerships = await this.prisma.vehicleOwnership.findMany({
      where: { unitId: id },
      orderBy: { startedAt: 'desc' },
      include: { customer: { select: CUSTOMER_FIELDS } },
    });

    return ownerships.map((o) => ({
      id: o.id,
      source: o.source,
      startedAt: o.startedAt,
      endedAt: o.endedAt,
      current: o.endedAt === null,
      customer: o.customer,
    }));
  }

  private assertSingleOwnerInput(dto: { customerId?: string; customer?: CustomerDto; customerName?: string }) {
    const given = [dto.customerId, dto.customer, dto.customerName].filter((v) => v !== undefined && v !== null);
    if (given.length > 1) {
      throw new BadRequestException('Indica el dueño con una sola opción: customerId, customer o customerName');
    }
  }

  private async resolveCustomer(tx: Tx, customerId?: string, data?: Partial<CustomerDto>): Promise<Customer | null> {
    if (customerId) {
      const existing = await tx.customer.findUnique({ where: { id: customerId } });
      if (!existing) throw new NotFoundException('Cliente no encontrado');
      return existing;
    }
    if (!data?.name) return null;

    return tx.customer.create({
      data: {
        name: data.name.trim(),
        phone: data.phone?.trim() || null,
        email: data.email?.trim().toLowerCase() || null,
        address: data.address?.trim() || null,
        city: data.city?.trim() || null,
        state: data.state?.trim() || null,
        postalCode: data.postalCode?.trim() || null,
      },
    });
  }

  /** Cierra el dueño actual y registra el nuevo; mantiene la copia en vehicle_units para los lectores anteriores. */
  private async assignOwner(tx: Tx, unitId: string, customer: Customer, source: string, startedAt: Date, actor: Actor) {
    await tx.vehicleOwnership.updateMany({
      where: { unitId, endedAt: null },
      data: { endedAt: startedAt },
    });

    await tx.vehicleOwnership.create({
      data: {
        unitId,
        customerId: customer.id,
        source,
        startedAt,
        actorType: actor.type,
        actorId: actor.id,
      },
    });

    return tx.vehicleUnit.update({
      where: { id: unitId },
      data: { customerId: customer.id, customerName: customer.name, customerPhone: customer.phone },
    });
  }

  async returnVehicle(id: string, dto: ReturnVehicleDto, actor: Actor) {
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

  async transferLocation(id: string, dto: TransferVehicleDto, actor: Actor) {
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