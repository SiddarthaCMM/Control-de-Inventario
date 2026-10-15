import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('summary')
  @Roles('ADMIN', 'SUPERADMIN', 'OPERATOR')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Resumen del dashboard' })
  @ApiQuery({ name: 'from', required: false, type: String })
  @ApiQuery({ name: 'to', required: false, type: String })
  getSummary(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.getSummary({ from, to });
  }

  @Get('advanced')
  @Roles('ADMIN', 'SUPERADMIN', 'OPERATOR')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Resumen avanzado del dashboard' })
  @ApiQuery({ name: 'from', required: false, type: String })
  @ApiQuery({ name: 'to', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'brand', required: false, type: String })
  @ApiQuery({ name: 'locationId', required: false, type: String })
  getAdvancedSummary(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('categoryId') categoryId?: string,
    @Query('brand') brand?: string,
    @Query('locationId') locationId?: string,
  ) {
    return this.service.getAdvancedSummary({ from, to, categoryId, brand, locationId });
  }
}

