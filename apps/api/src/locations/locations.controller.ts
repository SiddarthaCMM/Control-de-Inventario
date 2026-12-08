import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LocationsService } from './locations.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Locations')
@ApiBearerAuth()
@Controller('locations')
export class LocationsController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Listar ubicaciones' })
  findAll() {
    return this.service.findAll();
  }

  @Get('tree')
  @ApiOperation({ summary: 'Obtener árbol de ubicaciones' })
  getTree() {
    return this.service.getTree();
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear ubicación (Admin)' })
  create(@Body() dto: CreateLocationDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener ubicación por ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Actualizar ubicación (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/inactivate')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Inactivar ubicación (Admin)' })
  inactivate(@Param('id') id: string) {
    return this.service.inactivate(id);
  }

  @Get(':id/stock')
  @ApiOperation({ summary: 'Ver stock de productos y motos en ubicación' })
  getStock(@Param('id') id: string) {
    return this.service.getStock(id);
  }
}