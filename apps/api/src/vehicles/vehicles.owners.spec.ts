import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';

const actor = { id: 'dev-support', type: 'DEVICE' };

function vehicle(overrides: Record<string, unknown> = {}) {
  return {
    id: 'unit-1',
    vin: 'MD2A1AAX5RWA00004',
    brand: 'Marca Demo',
    model: 'Modelo 150',
    year: 2023,
    status: 'IN_STOCK',
    customerId: null,
    customerName: null,
    customerPhone: null,
    events: [],
    ...overrides,
  };
}

/** Prisma simulado: $transaction ejecuta el callback con el mismo cliente. */
function buildService(unit = vehicle()) {
  const prisma: any = {
    vehicleUnit: {
      findUnique: jest.fn().mockResolvedValue(unit),
      // Acumula los cambios, como haría la base.
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve(Object.assign(unit, data))),
      count: jest.fn().mockResolvedValue(1),
    },
    vehicleEvent: { create: jest.fn().mockResolvedValue({}) },
    customer: {
      findUnique: jest.fn(),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'cust-new', ...data })),
    },
    vehicleOwnership: {
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      create: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
  prisma.$transaction = jest.fn((fn: (tx: unknown) => unknown) => fn(prisma));
  return { service: new VehiclesService(prisma), prisma };
}

describe('VehiclesService: venta con dueño (contrato v2.0)', () => {
  it('crea el cliente, abre su registro en el historial y copia nombre y teléfono a la moto', async () => {
    const { service, prisma } = buildService();

    const result: any = await service.sale(
      'unit-1',
      { warrantyMonths: 12, customer: { name: ' Juan Pérez ', phone: '5512345678', address: 'Av. Juárez 120' } },
      actor,
    );

    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ name: 'Juan Pérez', phone: '5512345678', address: 'Av. Juárez 120' }),
    });
    expect(prisma.vehicleOwnership.updateMany).toHaveBeenCalledWith({
      where: { unitId: 'unit-1', endedAt: null },
      data: { endedAt: expect.any(Date) },
    });
    expect(prisma.vehicleOwnership.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ unitId: 'unit-1', customerId: 'cust-new', source: 'SALE', actorId: 'dev-support' }),
    });
    expect(result).toMatchObject({ status: 'SOLD', customerId: 'cust-new', customerName: 'Juan Pérez' });
  });

  it('acepta la forma anterior (customerName/customerPhone) y la convierte en cliente', async () => {
    const { service, prisma } = buildService();

    await service.sale('unit-1', { warrantyMonths: 6, customerName: 'Ana', customerPhone: '5550001111' }, actor);

    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ name: 'Ana', phone: '5550001111' }),
    });
  });

  it('sin datos de dueño registra la venta sin historial', async () => {
    const { service, prisma } = buildService();

    await service.sale('unit-1', { warrantyMonths: 6 }, actor);

    expect(prisma.vehicleOwnership.create).not.toHaveBeenCalled();
  });

  it('rechaza dos formas de indicar al dueño a la vez', async () => {
    const { service } = buildService();

    await expect(
      service.sale('unit-1', { warrantyMonths: 6, customerId: 'cust-1', customer: { name: 'Otro' } }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('con un customerId inexistente responde 404', async () => {
    const { service, prisma } = buildService();
    prisma.customer.findUnique.mockResolvedValue(null);

    await expect(service.sale('unit-1', { warrantyMonths: 6, customerId: 'nope' }, actor)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('VehiclesService: cambio de dueño', () => {
  it('solo aplica a motos vendidas', async () => {
    const { service } = buildService(vehicle({ status: 'IN_STOCK' }));

    await expect(service.changeOwner('unit-1', { customer: { name: 'Luis' } }, actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('cierra al dueño actual y registra al nuevo como OWNER_CHANGE', async () => {
    const { service, prisma } = buildService(vehicle({ status: 'SOLD', customerId: 'cust-old' }));
    prisma.customer.findUnique.mockResolvedValue({ id: 'cust-2', name: 'Luis', phone: null });

    await service.changeOwner('unit-1', { customerId: 'cust-2', startedAt: '2026-11-01T00:00:00.000Z' }, actor);

    const startedAt = new Date('2026-11-01T00:00:00.000Z');
    expect(prisma.vehicleOwnership.updateMany).toHaveBeenCalledWith({
      where: { unitId: 'unit-1', endedAt: null },
      data: { endedAt: startedAt },
    });
    expect(prisma.vehicleOwnership.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ customerId: 'cust-2', source: 'OWNER_CHANGE', startedAt }),
    });
  });

  it('exige indicar al nuevo dueño', async () => {
    const { service } = buildService(vehicle({ status: 'SOLD' }));

    await expect(service.changeOwner('unit-1', {}, actor)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('VehiclesService: alta con venta incluida', () => {
  it('rechaza un VIN ya registrado con un mensaje claro', async () => {
    const { service } = buildService();

    await expect(
      service.create({ vin: 'MD2A1AAX5RWA00004', brand: 'X', model: 'Y', year: 2024 }, actor),
    ).rejects.toThrow('El VIN ya está registrado');
  });
});

describe('VehiclesService.findOne: dueño completo', () => {
  it('con CUSTOMER_DATA_READ incluye el cliente con su dirección', async () => {
    const { service, prisma } = buildService(vehicle({ customerId: 'cust-1', customerName: 'Juan' }));
    prisma.customer.findUnique.mockResolvedValue({ id: 'cust-1', name: 'Juan', address: 'Av. Juárez 120' });

    const result: any = await service.findOne('unit-1', { type: 'DEVICE', scopes: ['VEHICLE_READ', 'CUSTOMER_DATA_READ'] });

    expect(result.customer).toMatchObject({ address: 'Av. Juárez 120' });
  });

  it('sin el permiso no incluye cliente ni customerId', async () => {
    const { service, prisma } = buildService(vehicle({ customerId: 'cust-1', customerName: 'Juan' }));

    const result: any = await service.findOne('unit-1', { type: 'DEVICE', scopes: ['VEHICLE_READ'] });

    expect(result).not.toHaveProperty('customer');
    expect(result).not.toHaveProperty('customerId');
    expect(result).not.toHaveProperty('customerName');
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
  });
});
