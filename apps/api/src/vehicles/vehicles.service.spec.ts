import { VehiclesService } from './vehicles.service';

const vehicle = {
  id: 'f3aa1bda-b3d4-4300-958a-3b5cffa2f1f1',
  vin: 'MD2A1AAX5RWA00004',
  brand: 'Marca Demo',
  model: 'Modelo 150',
  year: 2023,
  status: 'SOLD',
  customerName: 'Cliente de Prueba',
  customerPhone: '5551234567',
  events: [],
};

function buildService() {
  const prisma = {
    vehicleUnit: {
      findUnique: jest.fn().mockResolvedValue(vehicle),
      count: jest.fn().mockResolvedValue(3),
    },
  };
  return new VehiclesService(prisma as any);
}

describe('VehiclesService.findOne: datos de cliente', () => {
  it('un dispositivo con WARRANTY_READ y VEHICLE_READ NO recibe datos de cliente', async () => {
    const result = await buildService().findOne(vehicle.id, {
      type: 'DEVICE',
      id: 'dev-support',
      scopes: ['VEHICLE_READ', 'PRODUCT_READ', 'WARRANTY_READ', 'VEHICLE_MODEL_READ'],
    });

    expect(result).not.toHaveProperty('customerName');
    expect(result).not.toHaveProperty('customerPhone');
    expect(result.modelStock).toBe(3);
  });

  it('un dispositivo con CUSTOMER_DATA_READ sí los recibe', async () => {
    const result = await buildService().findOne(vehicle.id, {
      type: 'DEVICE',
      id: 'dev-mobile',
      scopes: ['VEHICLE_READ', 'CUSTOMER_DATA_READ'],
    });

    expect(result).toMatchObject({
      customerName: 'Cliente de Prueba',
      customerPhone: '5551234567',
    });
  });

  it('un ADMIN sí los recibe', async () => {
    const result = await buildService().findOne(vehicle.id, { type: 'USER', role: 'ADMIN' });

    expect(result).toHaveProperty('customerName');
  });

  it('un OPERATOR no los recibe', async () => {
    const result = await buildService().findOne(vehicle.id, { type: 'USER', role: 'OPERATOR' });

    expect(result).not.toHaveProperty('customerName');
    expect(result).not.toHaveProperty('customerPhone');
  });
});