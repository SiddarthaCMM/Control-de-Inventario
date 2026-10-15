import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ScanRulesService } from './scan-rules.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Scan Rules')
@ApiBearerAuth()
@Controller('scan-rules')
export class ScanRulesController {
  constructor(private readonly service: ScanRulesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar reglas de interpretación' })
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear regla (Admin)' })
  create(@Body() data: any) {
    return this.service.create(data);
  }

  @Post('test')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Probar regla sin guardar (Admin)' })
  test(@Body() data: any) {
    return this.service.testRule(data);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Actualizar regla (Admin)' })
  update(@Param('id') id: string, @Body() data: any) {
    return this.service.update(id, data);
  }

  @Delete(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Eliminar regla (Admin)' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}