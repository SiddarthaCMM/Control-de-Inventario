import { Controller, Get, Patch, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Alerts')
@ApiBearerAuth()
@Controller('alerts')
export class AlertsController {
  constructor(private readonly service: AlertsService) {}

  @Get()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar alertas' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'isRead', required: false, type: Boolean })
  findAll(
    @Query('type') type?: string,
    @Query('isRead') isRead?: string,
  ) {
    return this.service.findAll({
      type,
      isRead: isRead === undefined ? undefined : isRead === 'true'
    });
  }

  @Get('unread-count')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Contar alertas sin leer' })
  getUnreadCount() {
    return this.service.getUnreadCount();
  }

  @Patch(':id/read')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Marcar alerta como leída' })
  markAsRead(@Param('id') id: string, @Req() req: any) {
    return this.service.markAsRead(id, req.user.id);
  }
}