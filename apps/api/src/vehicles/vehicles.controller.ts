import { Controller, Get, Post, Body, Param, Query, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { SaleVehicleDto } from './dto/sale-vehicle.dto';
import { ReturnVehicleDto } from './dto/return-vehicle.dto';
import { Roles } from '../auth/roles.decorator';
import { RequireScopes } from '../auth/scopes.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ProductsService } from '../products/products.service';
import { TransferVehicleDto } from './dto/transfer-vehicle.dto';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(
    private readonly service: VehiclesService,
    private readonly productsService: ProductsService

  ) {}

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Registrar motocicleta (Admin)' })
  create(@Body() dto: CreateVehicleDto, @Req() req: any) {
    return this.service.create(dto, { id: req.user.id, type: req.user.type });
  }

  @Get()
  @RequireScopes('VEHICLE_READ')
  @ApiOperation({ summary: 'Listar motocicletas' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll({
      q, status,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20
    });
  }

  @Get('by-vin/:vin')
  @RequireScopes('VEHICLE_READ')
  @ApiOperation({ summary: 'Buscar motocicleta por VIN' })
  findByVin(@Param('vin') vin: string, @Req() req: any) {
    return this.service.findByVin(vin, req.user);
  }

  @Get(':id/events')
  @RequireScopes('VEHICLE_READ')
  @ApiOperation({ summary: 'Ver eventos de la motocicleta' })
  findEvents(@Param('id') id: string) {
    return this.service.findEvents(id);
  }

  @Get(':id')
  @RequireScopes('VEHICLE_READ')
  @ApiOperation({ summary: 'Obtener motocicleta por ID' })
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.service.findOne(id, req.user);
  }

  @Post(':id/sale')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Registrar venta de motocicleta (Admin)' })
  sale(@Param('id') id: string, @Body() dto: SaleVehicleDto, @Req() req: any) {
    return this.service.sale(id, dto, { id: req.user.id, type: req.user.type });
  }

  @Post(':id/return')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Registrar devolución de motocicleta (Admin)' })
  returnVehicle(@Param('id') id: string, @Body() dto: ReturnVehicleDto, @Req() req: any) {
    return this.service.returnVehicle(id, dto, { id: req.user.id, type: req.user.type });
  }

  @Get(':id/compatible-products')
  @RequireScopes('VEHICLE_READ', 'PRODUCT_READ')
  @ApiOperation({ summary: 'Ver refacciones compatibles con la motocicleta' })
  async findCompatibleProducts(@Param('id') id: string) {
    const vehicle = await this.service.findOne(id, { type: 'USER', role: 'SUPERADMIN' });
    if (!vehicle.modelId) return [];
    return this.productsService.findCompatibleProducts(vehicle.modelId, vehicle.year);
  }

  @Post(':id/transfer')
  @Roles('ADMIN', 'SUPERADMIN', 'OPERATOR')
  @RequireScopes('MOVEMENT_TRANSFER')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Transferir motocicleta de ubicación' })
  transferLocation(@Param('id') id: string, @Body() dto: TransferVehicleDto, @Req() req: any) {
    return this.service.transferLocation(id, dto, { id: req.user.id, type: req.user.type });
  }
}