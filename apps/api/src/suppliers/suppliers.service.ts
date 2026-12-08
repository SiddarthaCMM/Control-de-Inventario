import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/create-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  findAll(params: { q?: string; includeInactive?: boolean }) {
    return this.prisma.supplier.findMany({
      where: {
        AND: [
          params.includeInactive ? {} : { status: 'ACTIVE' },
          params.q ? { name: { contains: params.q, mode: 'insensitive' } } : {},
        ],
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateSupplierDto) {
    const name = dto.name.trim();
    await this.assertNameFree(name);
    return this.prisma.supplier.create({
      data: { ...dto, name, email: dto.email?.trim().toLowerCase() },
    });
  }

  async update(id: string, dto: UpdateSupplierDto) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) throw new NotFoundException('Proveedor no encontrado');
    const name = dto.name?.trim();
    if (name && name.toLowerCase() !== supplier.name.toLowerCase()) await this.assertNameFree(name, id);
    return this.prisma.supplier.update({
      where: { id },
      data: { ...dto, name, email: dto.email?.trim().toLowerCase() },
    });
  }

  /** El nombre es único sin distinguir mayúsculas, para no duplicar "ACME" y "Acme". */
  private async assertNameFree(name: string, exceptId?: string) {
    const existing = await this.prisma.supplier.findFirst({
      where: { name: { equals: name, mode: 'insensitive' }, ...(exceptId ? { id: { not: exceptId } } : {}) },
    });
    if (existing) throw new ConflictException('Ya existe un proveedor con ese nombre');
  }
}
