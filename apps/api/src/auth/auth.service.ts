import { Injectable, Logger, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from '../common/dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  // Se ejecuta al arrancar la API para asegurar que el superadmin exista
  async ensureSuperadminExists() {
    const email = this.config.get<string>('SUPERADMIN_EMAIL')!;
    const password = this.config.get<string>('SUPERADMIN_PASSWORD')!;

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) return;

    const hash = await argon2.hash(password);
    await this.prisma.user.create({
      data: {
        email,
        passwordHash: hash,
        role: 'SUPERADMIN',
        status: 'ACTIVE',
      },
    });
    this.logger.log(`Superadmin creado automáticamente: ${email}`);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    // No revelar si el email existe o no (mensajes genéricos)
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const pwMatches = await argon2.verify(user.passwordHash, dto.password);
    if (!pwMatches) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = await this.signAccessToken(user.id, user.role);
    const refreshToken = await this.signRefreshToken(user.id);

    // Hashear el refresh token antes de guardarlo en BD
    const rtHash = await argon2.hash(refreshToken);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: rtHash },
    });

    return { accessToken, refreshToken, user: { id: user.id, email: user.email, role: user.role } };
  }

  async logout(userId: string) {
    // Al deslogear, borramos el refresh token de la BD
    await this.prisma.user.updateMany({
      where: { id: userId, refreshTokenHash: { not: null } },
      data: { refreshTokenHash: null },
    });
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Acceso denegado');
    }

    const rtMatches = await argon2.verify(user.refreshTokenHash, refreshToken);
    if (!rtMatches) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Rotación de tokens
    const newAccessToken = await this.signAccessToken(user.id, user.role);
    const newRefreshToken = await this.signRefreshToken(user.id);

    const newRtHash = await argon2.hash(newRefreshToken);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: newRtHash },
    });

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  private async signAccessToken(userId: string, role: string): Promise<string> {
    return this.jwt.signAsync(
      { sub: userId, role },
      {
        secret: this.config.get<string>('JWT_SECRET')!,
        expiresIn: '15m',
      },
    );
  }

  private async signRefreshToken(userId: string): Promise<string> {
    return this.jwt.signAsync(
      { sub: userId },
      {
        secret: this.config.get<string>('JWT_SECRET')! + '-rt',
        expiresIn: '7d',
      },
    );
  }
}