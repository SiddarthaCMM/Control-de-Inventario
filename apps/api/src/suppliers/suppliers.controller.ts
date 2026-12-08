import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequireScopes } from '../auth/scopes.decorator';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/create-supplier.dto';

@ApiTags('Suppliers')
@ApiBearerAuth()
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly service: SuppliersService) {}

  @Get()
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Listar proveedores (activos, salvo includeInactive=true)' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  findAll(@Query('q') q?: string, @Query('includeInactive') includeInactive?: string) {
    return this.service.findAll({ q: q?.trim() || undefined, includeInactive: includeInactive === 'true' });
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @RequireScopes('PRODUCT_CREATE')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear proveedor (Admin o PRODUCT_CREATE)' })
  create(@Body() dto: CreateSupplierDto) {
    return this.service.create(dto);
  }

  // Sin @RequireScopes: los dispositivos no editan ni desactivan proveedores.
  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Editar o desactivar proveedor (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateSupplierDto) {
    return this.service.update(id, dto);
  }
}
