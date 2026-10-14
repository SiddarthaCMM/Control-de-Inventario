import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from './auth/public.decorator';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Public() // <- Agrega esto
  @ApiOperation({ summary: 'Verificar el estado del servidor y la base de datos' })
  @ApiResponse({ status: 200, description: 'El servidor está funcionando.' })
  @ApiResponse({ status: 503, description: 'No se pudo conectar a la BD.' })
  @Get('health')
  async checkHealth() {
    try {
      // Ejecuta una query trivial para verificar la conexión
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        success: true,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: 'No se pudo conectar a la base de datos',
      };
    }
  }
}