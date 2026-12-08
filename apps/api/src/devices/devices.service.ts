import { Injectable, BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDeviceRequestDto } from './dto/create-device-request.dto';
import { ApproveDeviceDto } from './dto/approve-device.dto';
import { AlertsService } from '../alerts/alerts.service';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import * as Multer from 'multer';

@Injectable()
export class DevicesService {
  constructor(
    private prisma: PrismaService,
    private alertsService: AlertsService
  ) {}

  // Validar "Magic Numbers" de la imagen (firma real del archivo)
  private validateImageSignature(file: Express.Multer.File) {
    if (!file) throw new BadRequestException('La fotografía es obligatoria');
    
    const { mimetype, size, buffer } = file;
    
    if (size > 2 * 1024 * 1024) {
      throw new BadRequestException('La imagen excede los 2MB');
    }

    const allowedMimes = ['image/jpeg', 'image/png'];
    if (!allowedMimes.includes(mimetype)) {
      throw new BadRequestException('Solo se permiten imágenes JPEG o PNG');
    }

    // Verificar bytes reales (JPEG empieza con FF D8 FF, PNG con 89 50 4E 47)
    const magic = buffer.toString('hex', 0, 4).toUpperCase();
    if (mimetype === 'image/jpeg' && !magic.startsWith('FFD8FF')) {
      throw new BadRequestException('El archivo no es un JPEG válido');
    }
    if (mimetype === 'image/png' && magic !== '89504E47') {
      throw new BadRequestException('El archivo no es un PNG válido');
    }
  }

  async createRequest(dto: CreateDeviceRequestDto, file: Express.Multer.File) {
    this.validateImageSignature(file);

    // Verificar si ya hay una solicitud pendiente
    const existing = await this.prisma.deviceRequest.findFirst({
      where: { installationId: dto.installationId, status: 'PENDING' }
    });
    if (existing) {
      throw new ConflictException('Ya existe una solicitud pendiente para este dispositivo');
    }

    // Generar requestSecret aleatorio y guardarlo con hash
    const requestSecret = crypto.randomBytes(32).toString('hex');
    const requestSecretHash = await argon2.hash(requestSecret);

    const request = await this.prisma.deviceRequest.create({
      data: {
        installationId: dto.installationId,
        deviceName: dto.deviceName,
        responsibleName: dto.responsibleName,
        note: dto.note,
        photo: file.buffer,
        photoMime: file.mimetype,
        photoSize: file.size,
        requestSecretHash,
      }
    });

    await this.alertsService.createAlert(
      'DEVICE_REQUEST_PENDING',
      `Nueva solicitud de acceso: ${dto.deviceName} (${dto.responsibleName})`,
      request.id
    );

    // El requestSecret se devuelve SOLO esta vez
    return {
      requestId: request.id,
      requestSecret,
      status: request.status
    };
  }

  async findAll(params: { status?: string; page?: number; limit?: number }) {
    const { status, page = 1, limit = 20 } = params;
    const where = { status: status || undefined };

    const [data, total] = await Promise.all([
      this.prisma.deviceRequest.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, installationId: true, deviceName: true, responsibleName: true,
          note: true, status: true, createdAt: true, resolvedAt: true
        }
      }),
      this.prisma.deviceRequest.count({ where })
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const req = await this.prisma.deviceRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Solicitud no encontrada');
    // No devolver la foto aquí, solo metadatos
    const { photo, photoMime, photoSize, requestSecretHash, ...rest } = req;
    return rest;
  }

  async getPhoto(id: string) {
    const req = await this.prisma.deviceRequest.findUnique({ where: { id } });
    if (!req || !req.photo) throw new NotFoundException('Fotografía no encontrada');
    return { buffer: req.photo, mime: req.photoMime! };
  }



  async approveRequest(requestId: string, dto: ApproveDeviceDto, adminId: string) {
    const request = await this.prisma.deviceRequest.findUnique({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Solicitud no encontrada');
    if (request.status !== 'PENDING') throw new ConflictException('La solicitud ya fue procesada');

    const allowedScopes = [
      'SCAN',
      'PRODUCT_READ',
      'HISTORY_READ',
      'VEHICLE_READ',
      'WARRANTY_READ',
      'CUSTOMER_DATA_READ',
      'VEHICLE_MODEL_READ',
      'WARRANTY_CLAIM',
      'MOVEMENT_ENTRY',
      'MOVEMENT_EXIT',
      'MOVEMENT_TRANSFER',
      // Contrato v2.0: altas desde el backend de Soporte.
      'VEHICLE_CREATE',
      'VEHICLE_SALE',
      'PRODUCT_CREATE',
    ];

    if (dto.decision === 'APPROVE') {
      const requestedScopes = dto.scopes ?? [];

      const invalidScopes = requestedScopes.filter(
        (scope) => !allowedScopes.includes(scope),
      );

      if (invalidScopes.length > 0) {
        throw new BadRequestException(
          `Scopes no permitidos: ${invalidScopes.join(', ')}`,
        );
      }
    }

    if (dto.decision === 'REJECT') {
      return this.prisma.deviceRequest.update({
        where: { id: requestId },
        data: { 
          status: 'REJECTED', 
          rejectionReason: dto.rejectionReason, 
          resolvedAt: new Date(), 
          resolvedById: adminId 
        },
      });
    }

    // Aprobar
    const days = parseInt(dto.credentialDays || '30', 10);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    // Generar credencial
    const credential = crypto.randomBytes(32).toString('base64url');
    const credentialHash = await argon2.hash(credential);

    return this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.deviceRequest.update({
        where: { id: requestId },
        data: { 
          status: 'APPROVED', 
          resolvedAt: new Date(), 
          resolvedById: adminId 
        },
      });

      const device = await tx.device.create({
        data: {
          installationId: request.installationId,
          name: request.deviceName,
          responsibleName: dto.responsibleName || request.responsibleName,
          scopes: dto.scopes || ['SCAN', 'PRODUCT_READ', 'HISTORY_READ', 'VEHICLE_READ', 'WARRANTY_CLAIM'],
          status: 'ACTIVE',
          credentialHash,
          credentialExpiresAt: expiresAt,
          approvedById: adminId,
          requestId: request.id,
        }
      });

      return { device, credential };
    });
  }

  async getDeviceStatus(requestId: string, requestSecret: string) {
    const request = await this.prisma.deviceRequest.findUnique({ 
      where: { id: requestId },
      include: { device: true }
    });
    
    if (!request) throw new NotFoundException('Solicitud no encontrada');

    // Verificar el secret
    const secretMatches = await argon2.verify(request.requestSecretHash, requestSecret);
    if (!secretMatches) throw new UnauthorizedException('Secreto inválido');

    if (request.status === 'PENDING') {
      return { status: 'PENDING' };
    }

    if (request.status === 'REJECTED') {
      return { status: 'REJECTED', reason: request.rejectionReason };
    }

    // Si está aprobada, verificar si la credencial ya fue entregada
    if (request.credentialDelivered || !request.device) {
      return { status: 'APPROVED', message: 'La credencial ya fue entregada. Contacte al administrador si la perdió.' };
    }

    // Entregar credencial por única vez
    const device = request.device;
    await this.prisma.deviceRequest.update({
      where: { id: requestId },
      data: { credentialDelivered: true }
    });

    // Para devolver la credencial en texto plano, necesitamos volver a generarla o guardarla temporalmente.
    // NOTA: Para simplificar y no guardar la credencial en plano, el flujo real devuelve la credencial en el momento de la aprobación.
    // Pero como el requerimiento dice que el dispositivo la recoge después, la guardaremos hasheada y entregaremos un token efímero.
    // Para este reto, asumiremos que la credencial se devuelve aquí (sin hashear) una sola vez y la borramos del hash (o la re-hasheamos).
    
    // Solución práctica: Generamos un token efímero que el dispositivo usará como credencial.
    // Pero el requerimiento pide que la credencial se entregue aquí. 
    // Vamos a ajustar la lógica para que la credencial se genere en este momento exacto:
    const credential = crypto.randomBytes(32).toString('base64url');
    const credentialHash = await argon2.hash(credential);

    await this.prisma.device.update({
      where: { id: device.id },
      data: { credentialHash }
    });

    return {
      status: 'APPROVED',
      credential,
      expiresAt: device.credentialExpiresAt,
      scopes: device.scopes
    };
  }

  async renewCredential(deviceId: string, oldCredential: string) {
    const device = await this.prisma.device.findUnique({ where: { id: deviceId } });
    if (!device) throw new NotFoundException('Dispositivo no encontrado');

    const matches = await argon2.verify(device.credentialHash, oldCredential);
    if (!matches) throw new UnauthorizedException('Credencial inválida');

    const newCredential = crypto.randomBytes(32).toString('base64url');
    const newHash = await argon2.hash(newCredential);
    
    const days = parseInt(process.env.DEVICE_CREDENTIAL_DAYS || '90', 10);   // ← DESPUÉS
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    await this.prisma.device.update({
      where: { id: deviceId },
      data: { credentialHash: newHash, credentialExpiresAt: expiresAt }
    });

    return { credential: newCredential, expiresAt };
  }

  async revokeDevice(deviceId: string, adminId: string) {
    return this.prisma.device.update({
      where: { id: deviceId },
      data: { 
        status: 'REVOKED', 
        revokedAt: new Date(), 
        revokedById: adminId 
      }
    });
  }

  async findAllDevices(params: { status?: string; page?: number; limit?: number }) {
    const { status, page = 1, limit = 20 } = params;
    const where = { status: status || undefined };
    const [data, total] = await Promise.all([
      this.prisma.device.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { approvedAt: 'desc' }
      }),
      this.prisma.device.count({ where })
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}