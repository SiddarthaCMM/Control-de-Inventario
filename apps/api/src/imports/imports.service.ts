import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as XLSX from 'xlsx';
import { randomUUID } from 'crypto';

@Injectable()
export class ImportsService {
  constructor(private prisma: PrismaService) {}

  // Prevenir inyección de fórmulas (CSV Injection)
  private sanitizeCell(value: any): any {
    if (typeof value === 'string' && ['=', '+', '-', '@'].includes(value.charAt(0))) {
      return `'${value}`;
    }
    return value;
  }

  private parseFile(file: Express.Multer.File): any[] {
    if (!file) throw new BadRequestException('Archivo no proporcionado');
    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
  }

  async importProducts(file: Express.Multer.File, mode: 'dry-run' | 'commit', adminId: string) {
    const rows = this.parseFile(file);
    const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (!mainLocation) throw new NotFoundException('Ubicación MAIN no encontrada');

    const errors: any[] = [];
    const validProducts: any[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // +2 porque la fila 1 es el header
      const sku = row.sku || row.SKU;
      const name = row.name || row.Nombre;
      const code = row.code || row.Codigo;
      const stock = parseInt(row.stock || row.Stock || '0', 10);

      if (!sku || !name || !code) {
        errors.push({ row: rowNum, error: 'Faltan campos obligatorios (sku, name, code)' });
        continue;
      }

      const existingSku = await this.prisma.product.findUnique({ where: { sku } });
      if (existingSku) {
        errors.push({ row: rowNum, error: `SKU ${sku} ya existe` });
        continue;
      }

      validProducts.push({ sku, name, code, stock });
    }

    if (mode === 'dry-run') {
      return { success: errors.length === 0, errorsCount: errors.length, errors, validCount: validProducts.length };
    }

    // Modo commit: guardar en BD
    const results = [];
    const defaultCategory = await this.prisma.productCategory.findFirst();

    for (const p of validProducts) {
      const product = await this.prisma.product.create({
        data: {
          sku: p.sku,
          name: p.name,
          categoryId: defaultCategory!.id,
          codes: { create: { value: p.code, kind: 'PRIMARY' } },
          stock: { create: { locationId: mainLocation.id, quantity: p.stock } }
        }
      });

      // Crear movimiento de entrada inicial
      await this.prisma.movement.create({
        data: {
          productId: product.id,
          locationId: mainLocation.id,
          type: 'ENTRY',
          quantity: p.stock,
          reason: 'Importación masiva',
          stockBefore: 0,
          stockAfter: p.stock,
          actorType: 'USER',
          actorId: adminId,
        }
      });
      results.push(product);
    }

    return { success: true, importedCount: results.length, errors };
  }

  async importVehicles(file: Express.Multer.File, mode: 'dry-run' | 'commit', adminId: string) {
    const rows = this.parseFile(file);
    const mainLocation = await this.prisma.location.findFirst({ where: { code: 'MAIN' } });
    if (!mainLocation) throw new NotFoundException('Ubicación MAIN no encontrada');

    const errors: any[] = [];
    const validVehicles: any[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const vin = (row.vin || row.VIN || '').toString().toUpperCase().trim();
      const brand = row.brand || row.Marca;
      const model = row.model || row.Modelo;
      const year = parseInt(row.year || row.Año || '2024', 10);

      if (!vin || !brand || !model) {
        errors.push({ row: rowNum, error: 'Faltan campos obligatorios (vin, brand, model)' });
        continue;
      }

      if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
        errors.push({ row: rowNum, error: `VIN ${vin} inválido (debe tener 17 caracteres sin I, O, Q)` });
        continue;
      }

      const existingVin = await this.prisma.vehicleUnit.findUnique({ where: { vin } });
      if (existingVin) {
        errors.push({ row: rowNum, error: `VIN ${vin} ya existe` });
        continue;
      }

      validVehicles.push({ vin, brand, model, year });
    }

    if (mode === 'dry-run') {
      return { success: errors.length === 0, errorsCount: errors.length, errors, validCount: validVehicles.length };
    }

    const results = [];
    for (const v of validVehicles) {
      const vehicle = await this.prisma.vehicleUnit.create({
        data: {
          vin: v.vin,
          brand: v.brand,
          model: v.model,
          year: v.year,
          locationId: mainLocation.id,
          status: 'IN_STOCK',
        }
      });

      await this.prisma.vehicleEvent.create({
        data: {
          unitId: vehicle.id,
          type: 'ENTRY',
          locationId: mainLocation.id,
          actorType: 'USER',
          actorId: adminId,
        }
      });
      results.push(vehicle);
    }

    return { success: true, importedCount: results.length, errors };
  }

  // MÉTODOS DE EXPORTACIÓN
  async exportProducts() {
    const products = await this.prisma.product.findMany({
      include: { codes: true, category: true, stock: true }
    });

    const data = products.map(p => ({
      SKU: this.sanitizeCell(p.sku),
      Nombre: this.sanitizeCell(p.name),
      Marca: this.sanitizeCell(p.brand),
      Categoria: this.sanitizeCell(p.category?.name),
      Codigo_Principal: this.sanitizeCell(p.codes.find(c => c.kind === 'PRIMARY')?.value),
      Stock: p.stock.reduce((sum, s) => sum + s.quantity, 0),
      Estado: p.status
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Productos');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  async exportMovements() {
    const movements = await this.prisma.movement.findMany({
      include: { product: true }
    });

    const data = movements.map(m => ({
      Fecha: m.occurredAt,
      Producto: this.sanitizeCell(m.product.name),
      Tipo: m.type,
      Cantidad: m.quantity,
      Stock_Antes: m.stockBefore,
      Stock_Despues: m.stockAfter,
      Motivo: this.sanitizeCell(m.reason)
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Movimientos');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }
}