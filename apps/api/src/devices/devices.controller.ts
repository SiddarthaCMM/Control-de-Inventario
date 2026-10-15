import { Controller, Post, Body, Get, Param, Query, UseGuards, UseInterceptors, UploadedFile, BadRequestException, Res, Patch, Headers, Req, UnauthorizedException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import type { Response } from 'express';
import * as argon2 from 'argon2'; 
import { DevicesService } from './devices.service';
import { CreateDeviceRequestDto } from './dto/create-device-request.dto';
import { ApproveDeviceDto } from './dto/approve-device.dto';
import { Public } from '../auth/public.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Throttle } from '@nestjs/throttler';


@ApiTags('Devices')
@Controller('devices')
export class DevicesController {
  constructor(private readonly service: DevicesService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 intentos por minuto
  @Post('requests')
  @ApiOperation({ summary: 'Solicitar acceso de dispositivo (Público)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        installationId: { type: 'string', format: 'uuid' },
        deviceName: { type: 'string' },
        responsibleName: { type: 'string' },
        note: { type: 'string' },
        photo: { type: 'string', format: 'binary' }, // Aquí le decimos que es un archivo
      },
      required: ['installationId', 'deviceName', 'responsibleName', 'photo']
    },
  })
  @UseInterceptors(FileInterceptor('photo', {
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  }))
  async createRequest(
    @Body() dto: CreateDeviceRequestDto,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) throw new BadRequestException('La fotografía es obligatoria');
    return this.service.createRequest(dto, file);
  }

  @Get('requests')
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar solicitudes (Admin)' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll({
      status,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20
    });
  }

  @Get('requests/:id')
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Obtener solicitud por ID (Admin)' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Get('requests/:id/photo')
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Obtener foto de la solicitud (Admin)' })
  async getPhoto(@Param('id') id: string, @Res() res: Response) {
    const photo = await this.service.getPhoto(id);
    res.setHeader('Content-Type', photo.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(photo.buffer);
  }

  @Patch('requests/:id/approval')
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Aprobar o rechazar solicitud (Admin)' })
  async approveRequest(
    @Param('id') id: string,
    @Body() dto: ApproveDeviceDto,
    @Req() req: any
  ) {
    const result = await this.service.approveRequest(id, dto, req.user.id);
    
    // Usamos 'in' para verificar si la propiedad 'device' existe en el resultado
    if ('device' in result && result.device) {
      return { success: true, message: 'Dispositivo aprobado. El dispositivo puede recoger su credencial.' };
    }
    return result;
  }

  @Public()
  @Get('requests/:id/status')
  @ApiOperation({ summary: 'Consultar estado de solicitud (Dispositivo)' })
  async getStatus(
    @Param('id') id: string,
    @Headers('x-request-secret') secret: string
  ) {
    if (!secret) throw new UnauthorizedException('Falta el header X-Request-Secret');
    return this.service.getDeviceStatus(id, secret);
  }

  @Post('credential/renew')
  @ApiOperation({ summary: 'Renovar credencial (Dispositivo)' })
  async renewCredential(@Req() req: any) {
    // El dispositivo envía su credencial vieja en el header Authorization: Device <credential>
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Device ')) throw new UnauthorizedException('Falta credencial');
    const oldCredential = authHeader.split(' ')[1];
    
    // Buscamos el dispositivo por el hash (esto es lento sin un índice, pero para el reto sirve)
    // En producción, el guard del dispositivo resolvería el ID y lo pasaría aquí.
    const devices = await this.service.findAllDevices({ limit: 1000 });
    let deviceId: string | null = null;
    for (const d of devices.data) {
      const matches = await argon2.verify(d.credentialHash, oldCredential);
      if (matches) { deviceId = d.id; break; }
    }
    if (!deviceId) throw new UnauthorizedException('Credencial inválida');

    return this.service.renewCredential(deviceId, oldCredential);
  }

  @Patch(':id/revoke')
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Revocar dispositivo (Admin)' })
  revoke(@Param('id') id: string, @Req() req: any) {
    return this.service.revokeDevice(id, req.user.id);
  }

  @Get()
  @ApiBearerAuth()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar dispositivos (Admin)' })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAllDevices(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAllDevices({
      status,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20
    });
  }
}