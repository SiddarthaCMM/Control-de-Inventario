import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { ResolveClaimDto } from './dto/resolve-claim.dto';
import { AlertsService } from '../alerts/alerts.service';

@Injectable()
export class WarrantyService {
  constructor(
    private prisma: PrismaService,
    private alertsService: AlertsService
  ) {}

  // Cálculo puro en el servidor (Regla de oro)
  async getWarrantyStatus(unitId: string, actor: any) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id: unitId } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');

    let status = 'NOT_APPLICABLE';
    let expiresAt = null;
    let daysRemaining = null;

    if (vehicle.warrantyVoidReason) {
      status = 'VOIDED';
    } else if (vehicle.soldAt && vehicle.warrantyMonths) {
      // Calcular fechas usando la fecha del servidor (new Date())
      expiresAt = new Date(vehicle.warrantyStartDate || vehicle.soldAt);
      expiresAt.setMonth(expiresAt.getMonth() + vehicle.warrantyMonths);
      
      const now = new Date();
      daysRemaining = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      status = daysRemaining >= 0 ? 'ACTIVE' : 'EXPIRED';
    }

    const openClaims = await this.prisma.warrantyClaim.count({ 
      where: { unitId, status: 'OPEN' } 
    });

    // Ocultar datos del cliente si no tiene permiso
    const canSeeCustomerData = 
      (actor.type === 'DEVICE' && actor.scopes.includes('CUSTOMER_DATA_READ')) ||
      (actor.type === 'USER' && ['SUPERADMIN', 'ADMIN'].includes(actor.role));

    const customer = canSeeCustomerData ? {
      customerName: vehicle.customerName,
      customerPhone: vehicle.customerPhone
    } : null;

    return {
      status,
      startDate: vehicle.warrantyStartDate,
      expiresAt,
      daysRemaining,
      coverage: vehicle.coverage,
      voidedReason: vehicle.warrantyVoidReason,
      openClaims,
      customer
    };
  }

  async createClaim(unitId: string, dto: CreateClaimDto, actor: any) {
    const vehicle = await this.prisma.vehicleUnit.findUnique({ where: { id: unitId } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');

    // Abrir un reclamo no cambia el estado de venta ni las existencias
    // Solo se registra el evento
    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.warrantyClaim.create({
        data: {
          unitId,
          description: dto.description,
          openedById: actor.id,
          status: 'OPEN'
        }
      });

      await this.alertsService.createAlert(
        'WARRANTY_CLAIM_OPENED',
        `Nuevo reclamo de garantía para la unidad ${vehicle.vin}`,
        claim.id
      );

      await tx.vehicleEvent.create({
        data: {
          unitId,
          type: 'WARRANTY_CLAIM',
          actorType: actor.type,
          actorId: actor.id,
          reason: dto.description
        }
      });

      return claim;
    });
  }

  async findAllClaims(params: { status?: string; page?: number; limit?: number }) {
    const { status, page = 1, limit = 20 } = params;
    const where = { status: status || undefined };
    const [data, total] = await Promise.all([
      this.prisma.warrantyClaim.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { openedAt: 'desc' }
      }),
      this.prisma.warrantyClaim.count({ where })
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async resolveClaim(claimId: string, dto: ResolveClaimDto, adminId: string) {
    const claim = await this.prisma.warrantyClaim.findUnique({ where: { id: claimId } });
    if (!claim) throw new NotFoundException('Reclamo no encontrado');
    if (claim.status !== 'OPEN') throw new BadRequestException('El reclamo ya fue resuelto');

    if (dto.status === 'REJECTED' && !dto.resolution) {
      throw new BadRequestException('Debe proporcionar un motivo de rechazo');
    }

    return this.prisma.warrantyClaim.update({
      where: { id: claimId },
      data: {
        status: dto.status,
        resolution: dto.resolution,
        resolvedById: adminId,
        resolvedAt: new Date()
      }
    });
  }
}