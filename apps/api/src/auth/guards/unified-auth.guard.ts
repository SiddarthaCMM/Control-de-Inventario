import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../../../prisma/prisma.service';
import { IS_PUBLIC_KEY } from '../public.decorator';
import { SCOPES_KEY } from '../scopes.decorator';

@Injectable()
export class UnifiedAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    if (!authHeader) throw new UnauthorizedException('No se proporcionó token de autenticación');

    const [type, token] = authHeader.split(' ');

    if (type === 'Bearer') {
      // Lógica para Usuarios Web
      try {
        const payload = await this.jwtService.verifyAsync(token, { secret: process.env.JWT_SECRET });
        const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
        if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Usuario no válido');
        request.user = { type: 'USER', id: user.id, role: user.role };
        return true;
      } catch {
        throw new UnauthorizedException('Token inválido o expirado');
      }
    } else if (type === 'Device') {
      // Lógica para Dispositivos Móviles
      const requiredScopes = this.reflector.getAllAndOverride<string[]>(SCOPES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
      if (!requiredScopes || requiredScopes.length === 0) {
        throw new ForbiddenException('Esta ruta no permite acceso desde dispositivos');
      }

      // Buscamos entre los dispositivos activos cual coincide con la credencial
      const activeDevices = await this.prisma.device.findMany({ where: { status: 'ACTIVE' } });
      let device = null;
      for (const d of activeDevices) {
        if (await argon2.verify(d.credentialHash, token)) {
          device = d;
          break;
        }
      }

      // Códigos estables: la app móvil los usa para volver a pedir acceso o renovar.
      if (!device) {
        throw new UnauthorizedException({ code: 'DEVICE_REVOKED', message: 'Credencial inválida o dispositivo revocado' });
      }

      if (device.credentialExpiresAt < new Date()) {
        throw new UnauthorizedException({ code: 'CREDENTIAL_EXPIRED', message: 'La credencial ha expirado' });
      }

      // Verificar si tiene el alcance necesario
      const hasScope = requiredScopes.some(scope => device.scopes.includes(scope));
      if (!hasScope) {
        throw new ForbiddenException({ code: 'FORBIDDEN', message: 'El dispositivo no tiene los permisos necesarios' });
      }

      // Actualizar lastSeenAt (máximo una vez por minuto para no saturar la BD)
      const now = new Date();
      if (!device.lastSeenAt || (now.getTime() - device.lastSeenAt.getTime() > 60000)) {
        await this.prisma.device.update({ where: { id: device.id }, data: { lastSeenAt: now } });
      }

      request.user = { type: 'DEVICE', id: device.id, scopes: device.scopes };
      return true;
    }

    throw new UnauthorizedException('Esquema de autenticación no soportado');
  }
}