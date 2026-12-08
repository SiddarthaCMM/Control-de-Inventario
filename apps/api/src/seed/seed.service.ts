import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    await this.ensureSuperadminExists();
    await this.ensureMainLocationExists();
    await this.ensureCategoriesExist();
    await this.ensureProductsExist();
    await this.ensureVehiclesExist();
    await this.ensureVehicleModelsExist();
    await this.ensureBusinessRulesExist();
    await this.ensureSupportDeviceExists();
    this.logger.log('Semilla de demostración verificada/completada');
  }

  /**
   * Dispositivo de servicio del backend de Soporte (INVENTORY-CONTRACT.md §2), para el arranque con docker compose.
   * Solo actúa si SUPPORT_DEVICE_CREDENTIAL está definida: en los entornos que no la definen no cambia nada.
   * Scopes del contrato v2.0: lectura, altas de motos/dueños/refacciones y datos del dueño.
   */
  private async ensureSupportDeviceExists() {
    const credential = this.config.get<string>('SUPPORT_DEVICE_CREDENTIAL');
    if (!credential) return;
    if (credential.length < 24) {
      this.logger.warn('SUPPORT_DEVICE_CREDENTIAL debe tener al menos 24 caracteres; no se crea el dispositivo.');
      return;
    }

    const installationId = 'support-backend';
    const scopes = [
      'VEHICLE_READ',
      'PRODUCT_READ',
      'WARRANTY_READ',
      'VEHICLE_MODEL_READ',
      'VEHICLE_CREATE',
      'VEHICLE_SALE',
      'PRODUCT_CREATE',
      'CUSTOMER_DATA_READ',
    ];
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 90);

    const existing = await this.prisma.device.findUnique({ where: { installationId } });
    if (existing) {
      if (existing.status === 'ACTIVE' && (await argon2.verify(existing.credentialHash, credential))) {
        // Credencial vigente: solo se agregan los scopes que falten (no se quitan los que haya dado un admin).
        const missing = scopes.filter((scope) => !existing.scopes.includes(scope));
        if (missing.length) {
          await this.prisma.device.update({
            where: { installationId },
            data: { scopes: [...existing.scopes, ...missing] },
          });
          this.logger.log(`Dispositivo support-backend: scopes agregados (${missing.join(', ')})`);
        }
        return;
      }
      await this.prisma.device.update({
        where: { installationId },
        data: { credentialHash: await argon2.hash(credential), credentialExpiresAt: expiresAt, status: 'ACTIVE', scopes, revokedAt: null, revokedById: null },
      });
      this.logger.log('Dispositivo support-backend actualizado con la credencial de SUPPORT_DEVICE_CREDENTIAL');
      return;
    }

    const superadmin = await this.prisma.user.findFirst({ where: { role: 'SUPERADMIN' } });
    if (!superadmin) return;

    await this.prisma.$transaction(async (tx) => {
      const request = await tx.deviceRequest.create({
        data: {
          installationId,
          deviceName: 'support-backend',
          responsibleName: 'Backend de Soporte (OmniDesk)',
          note: 'Creado por la semilla (SUPPORT_DEVICE_CREDENTIAL)',
          requestSecretHash: await argon2.hash(randomBytes(32).toString('hex')),
          status: 'APPROVED',
          credentialDelivered: true,
          resolvedAt: new Date(),
          resolvedById: superadmin.id,
        },
      });
      await tx.device.create({
        data: {
          installationId,
          name: 'support-backend',
          responsibleName: 'Backend de Soporte (OmniDesk)',
          scopes,
          status: 'ACTIVE',
          credentialHash: await argon2.hash(credential),
          credentialExpiresAt: expiresAt,
          approvedById: superadmin.id,
          requestId: request.id,
        },
      });
    });
    this.logger.log('Dispositivo support-backend creado (scopes del contrato)');
  }

  private async ensureSuperadminExists() {
    const email = this.config.get<string>('SUPERADMIN_EMAIL')!;
    const password = this.config.get<string>('SUPERADMIN_PASSWORD')!;

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) return;

    const hash = await argon2.hash(password);
    await this.prisma.user.create({
      data: { email, passwordHash: hash, role: 'SUPERADMIN', status: 'ACTIVE' },
    });
    this.logger.log(`Superadmin creado: ${email}`);
  }

  private async ensureMainLocationExists() {
    const code = 'MAIN';
    const existing = await this.prisma.location.findUnique({ where: { code } });
    if (existing) return;

    await this.prisma.location.create({
      data: { code, name: 'Principal', type: 'ALMACEN', status: 'ACTIVE' },
    });
    this.logger.log(`Ubicación '${code}' creada`);
  }

  private async ensureCategoriesExist() {
    const count = await this.prisma.productCategory.count();
    if (count > 0) return;

    const categories = ['Motor', 'Transmisión y cadena', 'Frenos', 'Suspensión y dirección', 'Eléctrico y encendido', 'Filtros y lubricantes', 'Llantas y rines', 'Carrocería y accesorios', 'Tornillería'];
    await this.prisma.productCategory.createMany({ data: categories.map(name => ({ name, status: 'ACTIVE' })) });
    this.logger.log(`${categories.length} categorías creadas`);
  }

  private async ensureProductsExist() {
    const superadmin = await this.prisma.user.findFirst({ where: { role: 'SUPERADMIN' } });
    const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (!superadmin || !mainLocation) return;

    const productsToSeed = [
      { sku: 'PRD001', name: 'Balatas delanteras', brand: 'Genérica', partNumber: 'BD-0001', categoryName: 'Frenos', code: '75010001', stock: 10 },
      { sku: 'PRD002', name: 'Filtro de aceite', brand: 'Genérica', partNumber: 'FA-0002', categoryName: 'Filtros y lubricantes', code: '75010002', stock: 5 },
      { sku: 'PRD003', name: 'Cadena de transmisión 428H', brand: 'Genérica', partNumber: 'CT-0003', categoryName: 'Transmisión y cadena', code: '75010003', stock: 12 },
    ];

    for (const p of productsToSeed) {
      const existing = await this.prisma.product.findUnique({ where: { sku: p.sku } });
      if (existing) continue;

      const category = await this.prisma.productCategory.findFirst({ where: { name: p.categoryName } });
      if (!category) continue;

      // Crear producto y código
      const product = await this.prisma.product.create({
        data: {
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          partNumber: p.partNumber,
          categoryId: category.id,
          codes: { create: { value: p.code, format: 'EAN13', kind: 'PRIMARY' } }
        }
      });

      // Crear stock inicial y movimiento ENTRY
      await this.prisma.stockLevel.create({
        data: { productId: product.id, locationId: mainLocation.id, quantity: p.stock }
      });

      await this.prisma.movement.create({
        data: {
          productId: product.id,
          locationId: mainLocation.id,
          type: 'ENTRY',
          quantity: p.stock,
          reason: 'Stock inicial sembrado',
          stockBefore: 0,
          stockAfter: p.stock,
          actorType: 'USER',
          actorId: superadmin.id,
        }
      });
    }
    this.logger.log('Productos de demostración verificados/creados');
  }

  private async ensureVehiclesExist() {
    const superadmin = await this.prisma.user.findFirst({ where: { role: 'SUPERADMIN' } });
    const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (!superadmin || !mainLocation) return;

    const vehiclesToSeed = [
      { vin: '3MZRF00A9N0000001', brand: 'Marca Demo', model: 'Modelo 150', year: 2026, color: 'Rojo', status: 'SOLD', soldAt: new Date('2026-06-15'), warrantyMonths: 12, coverage: 'Motor y transmisión' },
      { vin: 'MH1KC0000PK000002', brand: 'Marca Demo', model: 'Modelo 150', year: 2024, color: 'Negro', status: 'SOLD', soldAt: new Date('2024-03-10'), warrantyMonths: 12, coverage: 'Motor y transmisión' },
      { vin: 'LZSPCKLA8N8000003', brand: 'Marca Demo', model: 'Modelo 200', year: 2026, color: 'Azul', status: 'IN_STOCK', soldAt: null, warrantyMonths: null, coverage: null },
      { vin: 'MD2A1AAX5RWA00004', brand: 'Marca Demo', model: 'Modelo 200', year: 2025, color: 'Blanco', status: 'RETURNED', soldAt: new Date('2025-09-01'), warrantyMonths: 12, coverage: 'Motor y transmisión' },
    ];

    for (const v of vehiclesToSeed) {
      const existing = await this.prisma.vehicleUnit.findUnique({ where: { vin: v.vin } });
      if (existing) continue;

      const vehicle = await this.prisma.vehicleUnit.create({
        data: {
          vin: v.vin,
          brand: v.brand,
          model: v.model,
          year: v.year,
          color: v.color,
          locationId: mainLocation.id,
          status: v.status,
          soldAt: v.soldAt,
          warrantyStartDate: v.soldAt,
          warrantyMonths: v.warrantyMonths,
          coverage: v.coverage,
        }
      });

      // Evento ENTRY
      await this.prisma.vehicleEvent.create({
        data: {
          unitId: vehicle.id,
          type: 'ENTRY',
          locationId: mainLocation.id,
          actorType: 'USER',
          actorId: superadmin.id,
        }
      });
      
      // Evento SALE si aplica
      if (v.status === 'SOLD' || v.status === 'RETURNED') {
        await this.prisma.vehicleEvent.create({
          data: {
            unitId: vehicle.id,
            type: 'SALE',
            actorType: 'USER',
            actorId: superadmin.id,
            occurredAt: v.soldAt || new Date(), // <--- Cambia a esto
          }
        });
      }

      // Evento RETURN si aplica
      if (v.status === 'RETURNED') {
        await this.prisma.vehicleEvent.create({
          data: {
            unitId: vehicle.id,
            type: 'RETURN',
            actorType: 'USER',
            actorId: superadmin.id,
            reason: 'Devolución de cliente',
          }
        });
      }
    }
    this.logger.log('Vehículos de demostración verificados/creados');
  }

  private async ensureVehicleModelsExist() {
    const modelsToSeed = [
      { brand: 'Marca Demo', model: 'Modelo 150', yearFrom: 2020, yearTo: 2026 },
      { brand: 'Marca Demo', model: 'Modelo 200', yearFrom: 2022, yearTo: 2026 },
    ];

    for (const m of modelsToSeed) {
      const existing = await this.prisma.vehicleModel.findFirst({
        where: { brand: m.brand, model: m.model, yearFrom: m.yearFrom, yearTo: m.yearTo }
      });
      if (existing) continue;

      const createdModel = await this.prisma.vehicleModel.create({ data: m });
      
      // Vincular las motos existentes a estos modelos
      await this.prisma.vehicleUnit.updateMany({
        where: { brand: m.brand, model: m.model },
        data: { modelId: createdModel.id }
      });
    }
    this.logger.log('Modelos de motocicleta verificados/creados');
  }

  private async ensureBusinessRulesExist() {
    const rules = [
      { key: 'LOW_STOCK_THRESHOLD', value: '5', description: 'Avisar cuando el stock sea menor o igual a este número' },
      { key: 'ADJUSTMENT_APPROVAL_THRESHOLD', value: '10', description: 'Ajustes que cambien más unidades requieren aprobación' },
      { key: 'WARRANTY_EXPIRING_DAYS', value: '15', description: 'Avisar de garantías por vencer en X días' },
      { key: 'EXIT_REASON_REQUIRED', value: 'false', description: 'Forzar motivo en salidas de inventario' }
    ];

    for (const r of rules) {
      const exists = await this.prisma.businessRule.findUnique({ where: { key: r.key } });
      if (!exists) {
        await this.prisma.businessRule.create({ data: r });
      }
    }
    this.logger.log('Reglas de negocio verificadas/creadas');
  }
  
}