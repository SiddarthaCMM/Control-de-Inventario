import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateLocationDto) {
    const existingCode = await this.prisma.location.findUnique({ where: { code: dto.code } });
    if (existingCode) throw new ConflictException('El código de ubicación ya existe');

    if (dto.parentId) {
      const parent = await this.prisma.location.findUnique({ where: { id: dto.parentId } });
      if (!parent) throw new NotFoundException('Ubicación padre no encontrada');
    }

    return this.prisma.location.create({
      data: {
        name: dto.name,
        type: dto.type,
        code: dto.code,
        parentId: dto.parentId,
        status: 'ACTIVE'
      }
    });
  }

  async findAll() {
    return this.prisma.location.findMany({
      include: { parent: true },
      orderBy: { name: 'asc' }
    });
  }

  async getTree() {
    const locations = await this.prisma.location.findMany({
      include: { children: true },
      orderBy: { name: 'asc' }
    });
    // Filtrar solo los padres raíz para formar el árbol
    return locations.filter(l => !l.parentId);
  }

  async findOne(id: string) {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: { parent: true, children: true }
    });
    if (!location) throw new NotFoundException('Ubicación no encontrada');
    return location;
  }

  async update(id: string, dto: UpdateLocationDto) {
    await this.findOne(id);
    if (dto.code) {
      const existingCode = await this.prisma.location.findFirst({ where: { code: dto.code, NOT: { id } } });
      if (existingCode) throw new ConflictException('El código de ubicación ya existe');
    }
    return this.prisma.location.update({ where: { id }, data: dto });
  }

  async inactivate(id: string) {
    const location = await this.findOne(id);
    if (location.code === 'MAIN') throw new ConflictException('La ubicación MAIN no puede inactivarse');

    // Verificar si tiene stock
    const stockCount = await this.prisma.stockLevel.count({ 
      where: { locationId: id, quantity: { gt: 0 } } 
    });
    if (stockCount > 0) throw new ConflictException('No se puede inactivar una ubicación con existencias');

    // Verificar si tiene motos
    const vehicleCount = await this.prisma.vehicleUnit.count({ 
      where: { locationId: id, status: 'IN_STOCK' } 
    });
    if (vehicleCount > 0) throw new ConflictException('No se puede inactivar una ubicación con motocicletas en inventario');

    return this.prisma.location.update({ where: { id }, data: { status: 'INACTIVE' } });
  }

  async getStock(id: string) {
    await this.findOne(id);
    
    const [stockLevels, vehicleCount] = await Promise.all([
      this.prisma.stockLevel.findMany({
        where: { locationId: id, quantity: { gt: 0 } },
        include: { product: { select: { id: true, name: true, sku: true } } }
      }),
      this.prisma.vehicleUnit.count({ where: { locationId: id, status: 'IN_STOCK' } })
    ]);

    return {
      locationId: id,
      products: stockLevels,
      vehiclesInStock: vehicleCount
    };
  }
}