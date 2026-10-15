import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVehicleModelDto } from './dto/create-vehicle-model.dto';

@Injectable()
export class VehicleModelsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.vehicleModel.findMany({
      include: { _count: { select: { units: true, compatibleProducts: true } } },
      orderBy: { brand: 'asc' }
    });
  }

  async findOne(id: string) {
    const model = await this.prisma.vehicleModel.findUnique({ where: { id } });
    if (!model) throw new NotFoundException('Modelo no encontrado');
    return model;
  }

  async create(dto: CreateVehicleModelDto) {
    const existing = await this.prisma.vehicleModel.findFirst({
      where: { brand: dto.brand, model: dto.model, yearFrom: dto.yearFrom, yearTo: dto.yearTo }
    });
    if (existing) throw new ConflictException('Este modelo ya existe');

    return this.prisma.vehicleModel.create({ data: dto });
  }

  async update(id: string, dto: Partial<CreateVehicleModelDto>) {
    await this.findOne(id);
    return this.prisma.vehicleModel.update({ where: { id }, data: dto });
  }

  async inactivate(id: string) {
    await this.findOne(id);
    const count = await this.prisma.vehicleUnit.count({ where: { modelId: id } });
    if (count > 0) throw new ConflictException('No se puede inactivar un modelo con motocicletas asignadas');
    
    return this.prisma.vehicleModel.update({ where: { id }, data: { status: 'INACTIVE' } });
  }
}