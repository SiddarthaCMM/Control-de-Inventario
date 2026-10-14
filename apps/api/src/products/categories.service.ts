import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.productCategory.findMany({
      include: { children: true },
      orderBy: { name: 'asc' }
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.productCategory.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    return category;
  }

  create(data: { name: string; parentId?: string }) {
    return this.prisma.productCategory.create({ data });
  }

  async update(id: string, data: { name?: string; parentId?: string }) {
    await this.findOne(id);
    return this.prisma.productCategory.update({ where: { id }, data });
  }
}