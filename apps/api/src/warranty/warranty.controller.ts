import { Controller, Get, Post, Body, Param, Query, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { WarrantyService } from './warranty.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { ResolveClaimDto } from './dto/resolve-claim.dto';
import { Roles } from '../auth/roles.decorator';
import { RequireScopes } from '../auth/scopes.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Warranty')
@ApiBearerAuth()
@Controller()
export class WarrantyController {
  constructor(private readonly service: WarrantyService) {}

  @Get('vehicles/:id/warranty')
  @RequireScopes('WARRANTY_READ', 'VEHICLE_READ')
  @ApiOperation({ summary: 'Obtener estado de garantía' })
  getWarranty(@Param('id') id: string, @Req() req: any) {
    return this.service.getWarrantyStatus(id, req.user);
  }

  @Post('vehicles/:id/warranty/claims')
  @RequireScopes('WARRANTY_CLAIM')
  @Roles('OPERATOR', 'ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Abrir reclamo de garantía' })
  createClaim(@Param('id') id: string, @Body() dto: CreateClaimDto, @Req() req: any) {
    return this.service.createClaim(id, dto, { id: req.user.id, type: req.user.type });
  }

  @Get('warranty/claims')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar reclamos (Admin)' })
  @ApiQuery({ name: 'status', required: false })
  findAllClaims(@Query('status') status?: string) {
    return this.service.findAllClaims({ status });
  }

  @Patch('warranty/claims/:id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Resolver reclamo (Admin)' })
  resolveClaim(@Param('id') id: string, @Body() dto: ResolveClaimDto, @Req() req: any) {
    return this.service.resolveClaim(id, dto, req.user.id);
  }
}