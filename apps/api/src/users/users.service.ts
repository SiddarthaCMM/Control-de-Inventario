import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as argon2 from 'argon2';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, role: true, status: true, lastLoginAt: true }
    });
    return users;
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, status: true, lastLoginAt: true }
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('El correo ya está registrado');

    const hash = await argon2.hash(dto.password);
    return this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash: hash,
        role: dto.role || 'OPERATOR',
        status: 'ACTIVE'
      },
      select: { id: true, email: true, role: true, status: true }
    });
  }

  async update(id: string, dto: UpdateUserDto, actor: { id: string; role: string }) {
    const target = await this.findOne(id);

    // Reglas de permisos:
    // 1. Nadie toca al SUPERADMIN
    if (target.role === 'SUPERADMIN') {
      throw new ForbiddenException('No se puede modificar al Superadmin');
    }
    // 2. Un ADMIN no puede tocar a otro ADMIN
    if (actor.role === 'ADMIN' && target.role === 'ADMIN') {
      throw new ForbiddenException('Un administrador no puede modificar a otro administrador');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        email: dto.email,
        role: dto.role,
        status: dto.status
      },
      select: { id: true, email: true, role: true, status: true }
    });
  }

  async resetPassword(id: string, dto: ResetPasswordDto, actor: { id: string; role: string }) {
    const target = await this.findOne(id);

    if (target.role === 'SUPERADMIN' && actor.id !== id) {
      throw new ForbiddenException('No se puede cambiar la contraseña del Superadmin');
    }

    const hash = await argon2.hash(dto.newPassword);
    // Al cambiar la contraseña, invalidamos sus refresh tokens
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: hash, refreshTokenHash: null }
    });

    return { success: true };
  }

  async updateStatus(id: string, status: string, actor: { id: string; role: string }) {
    const target = await this.findOne(id);

    if (target.role === 'SUPERADMIN') {
      throw new ForbiddenException('El estado del Superadmin no puede cambiarse');
    }

    if (status === 'DISABLED') {
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });
      if (target.role === 'ADMIN' && admins <= 1) {
        throw new BadRequestException('No se puede desactivar al último administrador activo');
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, role: true, status: true }
    });
  }
}