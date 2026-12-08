import { BadRequestException, ConflictException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductIntakeDto } from './dto/product-intake.dto';

const actor = { id: 'dev-support', type: 'DEVICE' };

const base: ProductIntakeDto = {
  sku: 'BAL-001',
  name: 'Balatas delanteras',
  categoryId: 'cat-1',
  price: 350,
  cost: 200,
};

function buildService() {
  const prisma: any = {
    product: {
      findUnique: jest.fn().mockImplementation(({ where }) =>
        Promise.resolve(where.id ? { id: where.id, sku: 'BAL-001' } : null),
      ),
      create: jest.fn().mockResolvedValue({ id: 'prod-1' }),
    },
    productCode: { findFirst: jest.fn().mockResolvedValue(null) },
    vehicleUnit: { findFirst: jest.fn().mockResolvedValue(null) },
    productCategory: { findUnique: jest.fn().mockResolvedValue({ id: 'cat-1' }) },
    supplier: { findUnique: jest.fn().mockResolvedValue({ id: 'sup-1', status: 'ACTIVE' }) },
    vehicleModel: { count: jest.fn().mockResolvedValue(0) },
    location: {
      findUnique: jest.fn().mockResolvedValue({ id: 'loc-2' }),
      findFirst: jest.fn().mockResolvedValue({ id: 'loc-main' }),
    },
    stockLevel: { create: jest.fn().mockResolvedValue({}) },
    movement: { create: jest.fn().mockResolvedValue({}) },
  };
  prisma.$transaction = jest.fn((fn: (tx: unknown) => unknown) => fn(prisma));
  return { service: new ProductsService(prisma), prisma };
}

describe('ProductsService.intake (contrato v2.0)', () => {
  it('crea producto, código por defecto, compatibilidad y existencia inicial en una transacción', async () => {
    const { service, prisma } = buildService();
    prisma.vehicleModel.count.mockResolvedValue(2);

    await service.intake(
      { ...base, supplierId: 'sup-1', modelIds: ['m-1', 'm-2', 'm-1'], initialStock: { quantity: 8 } },
      actor,
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        sku: 'BAL-001',
        supplierId: 'sup-1',
        price: 350,
        cost: 200,
        codes: { create: [{ value: 'BAL-001', format: undefined, kind: 'PRIMARY' }] },
        compatibleModels: { create: [{ modelId: 'm-1' }, { modelId: 'm-2' }] },
      }),
    });
    expect(prisma.stockLevel.create).toHaveBeenCalledWith({
      data: { productId: 'prod-1', locationId: 'loc-main', quantity: 8 },
    });
    expect(prisma.movement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: 'ENTRY', quantity: 8, stockBefore: 0, stockAfter: 8, actorId: 'dev-support' }),
    });
  });

  it('con existencia 0 no registra movimiento', async () => {
    const { service, prisma } = buildService();

    await service.intake({ ...base, initialStock: { quantity: 0 } }, actor);

    expect(prisma.movement.create).not.toHaveBeenCalled();
    expect(prisma.stockLevel.create).not.toHaveBeenCalled();
  });

  it('usa la ubicación indicada', async () => {
    const { service, prisma } = buildService();

    await service.intake({ ...base, initialStock: { quantity: 3, locationId: 'loc-2' } }, actor);

    expect(prisma.stockLevel.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ locationId: 'loc-2' }),
    });
  });

  it('rechaza un SKU repetido', async () => {
    const { service, prisma } = buildService();
    prisma.product.findUnique.mockResolvedValue({ id: 'otro' });

    await expect(service.intake(base, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rechaza un modelo compatible inexistente', async () => {
    const { service, prisma } = buildService();
    prisma.vehicleModel.count.mockResolvedValue(1);

    await expect(service.intake({ ...base, modelIds: ['m-1', 'm-x'] }, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rechaza un proveedor inactivo', async () => {
    const { service, prisma } = buildService();
    prisma.supplier.findUnique.mockResolvedValue({ id: 'sup-1', status: 'INACTIVE' });

    await expect(service.intake({ ...base, supplierId: 'sup-1' }, actor)).rejects.toThrow('El proveedor no existe o está inactivo');
  });

  it('rechaza un código que coincide con un VIN', async () => {
    const { service, prisma } = buildService();
    prisma.vehicleUnit.findFirst.mockResolvedValue({ id: 'unit-1' });

    await expect(service.intake(base, actor)).rejects.toThrow('VIN');
  });

  it('rechaza códigos repetidos en la misma petición', async () => {
    const { service } = buildService();

    await expect(
      service.intake({ ...base, codes: [{ value: 'A1' }, { value: 'A1' }] }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
