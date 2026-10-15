import { Controller, Get, Patch, Param, Body, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MovementsService } from './movements.service';
import { PrismaService } from '../../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApiException } from '../common/exceptions/api-exception';

@ApiTags('Approvals')
@ApiBearerAuth()
@Controller('approvals')
export class ApprovalsController {
  constructor(
    private prisma: PrismaService,
    private movementsService: MovementsService
  ) {}

  @Get()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar aprobaciones pendientes' })
  findAll() {
    return this.prisma.pendingApproval.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' }
    });
  }

  @Patch(':id/approve')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Aprobar solicitud' })
  async approve(@Param('id') id: string, @Req() req: any) {
    const approval = await this.prisma.pendingApproval.findUnique({ where: { id } });
    if (!approval || approval.status !== 'PENDING') throw new ApiException(409, 'CONFLICT', 'La solicitud no está pendiente');

    // Ejecutar el ajuste
    const payload = approval.payload as any;
    await this.movementsService.applyAdjustment(payload, payload.locationId, { id: req.user.id, type: req.user.type });

    return this.prisma.pendingApproval.update({
      where: { id },
      data: { status: 'APPROVED', approvedById: req.user.id, resolvedAt: new Date() }
    });
  }

  @Patch(':id/reject')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Rechazar solicitud' })
  async reject(@Param('id') id: string, @Body('reason') reason: string, @Req() req: any) {
    const approval = await this.prisma.pendingApproval.findUnique({ where: { id } });
    if (!approval || approval.status !== 'PENDING') throw new ApiException(409, 'CONFLICT', 'La solicitud no está pendiente');

    return this.prisma.pendingApproval.update({
      where: { id },
      data: { status: 'REJECTED', approvedById: req.user.id, rejectionReason: reason, resolvedAt: new Date() }
    });
  }
}