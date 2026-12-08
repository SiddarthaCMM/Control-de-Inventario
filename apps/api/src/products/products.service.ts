import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductIntakeDto } from './dto/product-intake.dto';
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
    if (dto.supplierId) await this.assertActiveSupplier(dto.supplierId);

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

  /**
   * Alta de una refacción en un solo paso (contrato v2.0). Todo o nada: si falla la compatibilidad
   * o la existencia inicial, no queda una refacción a medias.
   */
  async intake(dto: ProductIntakeDto, actor: { id: string; type: string }) {
    const { modelIds = [], initialStock, reason, codes: inputCodes, ...product } = dto;
    const sku = product.sku.trim();
    if (!sku) throw new BadRequestException('El SKU es obligatorio');

    const codes = (inputCodes?.length ? inputCodes : [{ value: sku, isPrimary: true }])
      .map((c) => ({ ...c, value: c.value.trim() }));
    const values = codes.map((c) => c.value);
    if (new Set(values).size !== values.length) throw new BadRequestException('Hay códigos repetidos');

    // Validaciones con mensajes claros (sin ellas, Prisma respondería con un 500).
    if (await this.prisma.product.findUnique({ where: { sku } })) throw new ConflictException('El SKU ya existe');
    if (await this.prisma.productCode.findFirst({ where: { value: { in: values } } })) {
      throw new ConflictException('Uno de los códigos ya existe');
    }
    if (await this.prisma.vehicleUnit.findFirst({ where: { vin: { in: values.map((v) => v.toUpperCase()) } } })) {
      throw new ConflictException('Un código no puede coincidir con el VIN de una motocicleta');
    }
    if (!(await this.prisma.productCategory.findUnique({ where: { id: product.categoryId } }))) {
      throw new BadRequestException('La categoría no existe');
    }
    if (product.supplierId) await this.assertActiveSupplier(product.supplierId);

    const uniqueModelIds = [...new Set(modelIds)];
    if (uniqueModelIds.length) {
      const found = await this.prisma.vehicleModel.count({ where: { id: { in: uniqueModelIds } } });
      if (found !== uniqueModelIds.length) throw new BadRequestException('Uno de los modelos compatibles no existe');
    }

    const quantity = initialStock?.quantity ?? 0;
    const location = initialStock?.locationId
      ? await this.prisma.location.findUnique({ where: { id: initialStock.locationId } })
      : await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (quantity > 0 && !location) throw new BadRequestException('La ubicación no existe');

    const productId = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...product,
          sku,
          cost: product.cost ?? null,
          price: product.price ?? null,
          codes: {
            create: codes.map((c, i) => ({
              value: c.value,
              format: c.format,
              // Sin indicación explícita, el primer código es el principal.
              kind: (c.isPrimary ?? i === 0) ? 'PRIMARY' : 'ALTERNATE',
            })),
          },
          compatibleModels: uniqueModelIds.length
            ? { create: uniqueModelIds.map((modelId) => ({ modelId })) }
            : undefined,
        },
      });

      if (quantity > 0 && location) {
        await tx.stockLevel.create({ data: { productId: created.id, locationId: location.id, quantity } });
        await tx.movement.create({
          data: {
            productId: created.id,
            locationId: location.id,
            type: 'ENTRY',
            quantity,
            reason: reason?.trim() || 'Alta inicial de la refacción',
            stockBefore: 0,
            stockAfter: quantity,
            actorType: actor.type,
            actorId: actor.id,
          },
        });
      }

      return created.id;
    });

    const created = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        codes: true,
        category: true,
        supplier: true,
        stock: { include: { location: { select: { id: true, name: true, code: true } } } },
        compatibleModels: { include: { model: true } },
      },
    });
    return created!;
  }

  private async assertActiveSupplier(supplierId: string) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier || supplier.status !== 'ACTIVE') throw new BadRequestException('El proveedor no existe o está inactivo');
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
      include: { codes: true, category: true, supplier: true, stock: { include: { location: { select: { name: true, code: true } } } } }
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