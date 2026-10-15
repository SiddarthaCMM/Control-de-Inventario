import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDeviceRequestDto } from './dto/create-device-request.dto';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import * as Multer from 'multer';

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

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
}