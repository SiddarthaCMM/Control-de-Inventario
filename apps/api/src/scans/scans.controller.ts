import { Controller, Post, Get, Patch, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ScansService } from './scans.service';
import { ScanDto } from './dto/scan.dto';
import { RequireScopes } from '../auth/scopes.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Scans')
@ApiBearerAuth()
@Controller('scans')
export class ScansController {
  constructor(private readonly service: ScansService) {}

  @Post('interpret')
  @RequireScopes('SCAN')
  @ApiOperation({ summary: 'Interpretar código escaneado (Productos o VIN)' })
  interpret(@Body() dto: ScanDto, @Req() req: any) {
    return this.service.interpret(dto, req.user);
  }

  @Get('unknown')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar escaneos desconocidos pendientes (Admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findUnknown(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findUnknownScans({ 
      page: page ? Number(page) : 1, 
      limit: limit ? Number(limit) : 20 
    });
  }

  @Patch(':id/classification')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Clasificar código desconocido (Admin)' })
  classify(
    @Param('id') id: string,
    @Body() dto: { action: string; productId?: string },
    @Req() req: any
  ) {
    return this.service.classifyScan(id, dto, req.user.id);
  }
}