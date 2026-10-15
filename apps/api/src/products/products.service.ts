import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProductDto) {
    const existingSku = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
    if (existingSku) throw new ConflictException('El SKU ya existe');

    const codes = dto.codes.map(c => c.value);
    const existingCode = await this.prisma.productCode.findFirst({ where: { value: { in: codes } } });
    if (existingCode) throw new ConflictException('Uno de los códigos ya existe');

    return this.prisma.product.create({
      data: {
        ...dto,
        cost: dto.cost ? Number(dto.cost) : null,
        price: dto.price ? Number(dto.price) : null,
        codes: {
          create: dto.codes.map(c => ({
            value: c.value.trim(),
            format: c.format,
            kind: c.isPrimary ? 'PRIMARY' : 'ALTERNATE',
          })),
        },
      },
      include: { codes: true, category: true },
    });
  }

  async findAll(params: { q?: string; categoryId?: string; status?: string; page?: number; limit?: number }) {
    const { q, categoryId, status, page = 1, limit = 20 } = params;
    
    // Agregamos el tipo Prisma.ProductWhereInput aquí:
    const where: Prisma.ProductWhereInput = {
      AND: [
        q ? { OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
          { partNumber: { contains: q, mode: 'insensitive' } },
          { codes: { some: { value: { contains: q, mode: 'insensitive' } } } }
        ]} : {},
        categoryId ? { categoryId } : {},
        status ? { status } : {},
      ]
    };

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: { codes: true, category: true, stock: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.product.count({ where })
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { codes: true, category: true, stock: { include: { location: { select: { name: true, code: true } } } } }
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  async findByCode(value: string) {
    const code = await this.prisma.productCode.findUnique({
      where: { value: value.trim() },
      include: { product: { include: { codes: true, category: true } } }
    });
    if (!code) throw new NotFoundException('Código no registrado');
    return code.product;
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);
    
    // Si vienen nuevos códigos, los validamos
    if (dto.codes) {
      const codes = dto.codes.map(c => c.value);
      const existingCode = await this.prisma.productCode.findFirst({ 
        where: { value: { in: codes }, productId: { not: id } } 
      });
      if (existingCode) throw new ConflictException('Uno de los códigos ya pertenece a otro producto');
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        cost: dto.cost ? Number(dto.cost) : undefined,
        price: dto.price ? Number(dto.price) : undefined,
        codes: dto.codes ? {
          deleteMany: { productId: id },
          create: dto.codes.map(c => ({
            value: c.value.trim(),
            format: c.format,
            kind: c.isPrimary ? 'PRIMARY' : 'ALTERNATE',
          }))
        } : undefined
      },
      include: { codes: true, category: true }
    });
  }

  async inactivate(id: string) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: { status: 'INACTIVE' }
    });
  }

  async setCompatibility(productId: string, modelIds: string[]) {
    await this.findOne(productId);
    
    // Eliminar las compatibilidades anteriores y crear las nuevas
    await this.prisma.productCompatibility.deleteMany({ where: { productId } });
    
    if (modelIds.length === 0) return { success: true };
    
    await this.prisma.productCompatibility.createMany({
      data: modelIds.map(modelId => ({ productId, modelId }))
    });

    return { success: true };
  }

  async findCompatibleProducts(modelId: string, year?: number) {
    const products = await this.prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        compatibleModels: {
          some: {
            modelId,
            AND: [
              year ? { OR: [{ yearFrom: null }, { yearFrom: { lte: year } }] } : {},
              year ? { OR: [{ yearTo: null }, { yearTo: { gte: year } }] } : {}
            ]
          }
        }
      },
      include: { 
        codes: true, 
        stock: true,
        category: true,
        compatibleModels: { include: { model: true } } 
      }
    });

    // Devolver en el mismo formato paginado que el resto de la API
    return {
      data: products,
      meta: { total: products.length, totalPages: 1 }
    };
  }
}