import { Controller, Get, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BusinessRulesService } from './business-rules.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Business Rules')
@ApiBearerAuth()
@Controller('business-rules')
export class BusinessRulesController {
  constructor(private readonly service: BusinessRulesService) {}

  @Get()
  @ApiOperation({ summary: 'Ver reglas de negocio' })
  findAll() {
    return this.service.findAll();
  }

  @Patch(':key')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Actualizar regla (Admin)' })
  update(@Param('key') key: string, @Body('value') value: string) {
    return this.service.update(key, value);
  }
}