import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { VehicleModelsService } from './vehicle-models.service';
import { CreateVehicleModelDto } from './dto/create-vehicle-model.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Vehicle Models')
@ApiBearerAuth()
@Controller('vehicle-models')
export class VehicleModelsController {
  constructor(private readonly service: VehicleModelsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar modelos de moto' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener modelo por ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear modelo (Admin)' })
  create(@Body() dto: CreateVehicleModelDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Actualizar modelo (Admin)' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateVehicleModelDto>) {
    return this.service.update(id, dto);
  }

  @Patch(':id/inactivate')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Inactivar modelo (Admin)' })
  inactivate(@Param('id') id: string) {
    return this.service.inactivate(id);
  }
}