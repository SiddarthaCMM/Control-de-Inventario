import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    await this.ensureSuperadminExists();
    await this.ensureMainLocationExists();
  }

  private async ensureSuperadminExists() {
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

  private async ensureMainLocationExists() {
    const code = 'MAIN';
    const existing = await this.prisma.location.findUnique({ where: { code } });
    if (existing) return;

    await this.prisma.location.create({
      data: {
        code,
        name: 'Principal',
        type: 'ALMACEN',
        status: 'ACTIVE',
      },
    });
    this.logger.log(`Ubicación predeterminada '${code}' creada`);
  }
}