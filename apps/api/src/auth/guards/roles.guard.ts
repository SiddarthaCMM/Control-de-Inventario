import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();

    // Si es un dispositivo, no se le aplican los roles de usuario (ya pasó el scope guard)
    if (user?.type === 'DEVICE') return true;

    // El SUPERADMIN siempre tiene acceso a todo
    if (user?.role === 'SUPERADMIN') return true;

    return requiredRoles.some((role) => user?.role === role);
  }
}