import { Controller, Post, Get, Body, Query, UseInterceptors, UploadedFile, Res, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiBody, ApiQuery } from '@nestjs/swagger';
import type { Response } from 'express';
import { ImportsService } from './imports.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Imports & Exports')
@ApiBearerAuth()
@Controller()
export class ImportsController {
  constructor(private readonly service: ImportsService) {}

  @Post('products/import')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Importar productos desde CSV/Excel (Admin)' })
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiQuery({ name: 'mode', required: false, enum: ['dry-run', 'commit'] })
  async importProducts(
    @UploadedFile() file: Express.Multer.File,
    @Query('mode') mode: 'dry-run' | 'commit' = 'dry-run',
    @Req() req: any
  ) {
    if (!file) throw new BadRequestException('Archivo no proporcionado');
    return this.service.importProducts(file, mode, req.user.id);
  }

  @Post('vehicles/import')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Importar motocicletas desde CSV/Excel (Admin)' })
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiQuery({ name: 'mode', required: false, enum: ['dry-run', 'commit'] })
  async importVehicles(
    @UploadedFile() file: Express.Multer.File,
    @Query('mode') mode: 'dry-run' | 'commit' = 'dry-run',
    @Req() req: any
  ) {
    if (!file) throw new BadRequestException('Archivo no proporcionado');
    return this.service.importVehicles(file, mode, req.user.id);
  }

  @Get('products/export')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Exportar productos a Excel (Admin)' })
  async exportProducts(@Res() res: Response) {
    const buffer = await this.service.exportProducts();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=productos.xlsx');
    res.send(buffer);
  }

  @Get('movements/export')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Exportar movimientos a Excel (Admin)' })
  async exportMovements(@Res() res: Response) {
    const buffer = await this.service.exportMovements();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=movimientos.xlsx');
    res.send(buffer);
  }
}