import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VehiclesService } from '../vehicles/vehicles.service';
import { WarrantyService } from '../warranty/warranty.service';
import { AlertsService } from '../alerts/alerts.service';
import { ScanDto } from './dto/scan.dto';

@Injectable()
export class ScansService {
  constructor(
    private prisma: PrismaService,
    private vehiclesService: VehiclesService,
    private warrantyService: WarrantyService,
    private alertsService: AlertsService
  ) {}

  // Normaliza el valor: trim, mayúsculas, sin espacios, guiones ni asteriscos
  private normalizeValue(raw: string): string {
    return raw.trim().toUpperCase().replace(/[\s\-\*]/g, '');
  }

  // Verifica si tiene forma de VIN (17 alfanuméricos sin I, O, Q)
  private isVinFormat(value: string): boolean {
    return /^[A-HJ-NPR-Z0-9]{17}$/.test(value);
  }

  async interpret(dto: ScanDto, actor: any) {
    const rawValue = dto.rawValue;
    const normalized = this.normalizeValue(rawValue);

    // Si se reenvía el mismo clientScanId, devolver el escaneo original
    if (dto.clientScanId) {
      const existing = await this.prisma.scan.findUnique({ where: { clientScanId: dto.clientScanId } });
      if (existing) {
        // Devolvemos el mismo formato de respuesta para no confundir a TypeScript
        return {
          scanId: existing.id,
          kind: existing.kind,
          rawValue: existing.rawValue,
          normalizedValue: existing.normalizedValue,
          looksLikeVin: this.isVinFormat(existing.normalizedValue),
          product: existing.productId ? await this.prisma.product.findUnique({ where: { id: existing.productId } }) : null,
          vehicle: null,
          warranty: null,
        };
      }
    }

    let kind = 'UNKNOWN';
    let productId = null;
    let vehicleId = null;
    let vehicleData: any = null;
    let warrantyData: any = null;

    // 1. Si tiene forma de VIN, buscar en vehículos primero
    if (this.isVinFormat(normalized)) {
      const vehicle = await this.prisma.vehicleUnit.findUnique({
        where: { vin: normalized },
        include: { location: true }
      });

      if (vehicle) {
        kind = 'VEHICLE';
        vehicleId = vehicle.id;
        
        // Obtener datos completos y garantía usando los servicios existentes
        vehicleData = await this.vehiclesService.findOne(vehicle.id, actor);
        warrantyData = await this.warrantyService.getWarrantyStatus(vehicle.id, actor);
      } else {
        // VIN con formato válido pero no registrado
        kind = 'UNKNOWN';
      }
    }

    // 2. Si no es VIN o no se encontró, buscar en ubicaciones (API-22)
    if (kind === 'UNKNOWN') {
      const location = await this.prisma.location.findUnique({
        where: { code: normalized }
      });
      
      if (location && location.status === 'ACTIVE') {
        kind = 'LOCATION';
        const locScan = await this.prisma.scan.create({
          data: {
            rawValue,
            normalizedValue: normalized,
            format: dto.format,
            kind,
            actorType: actor.type,
            actorId: actor.id,
            clientScanId: dto.clientScanId,
          }
        });
        
        return {
          scanId: locScan.id,
          kind,
          rawValue,
          normalizedValue: normalized,
          looksLikeVin: false,
          product: null,
          vehicle: null,
          warranty: null,
          location: location // Devolvemos los datos de la ubicación
        };
      }
    }

    // 3. Si no es ubicación, buscar en productos (flujo normal API-13)
    if (kind === 'UNKNOWN') {
      const code = await this.prisma.productCode.findUnique({
        where: { value: normalized },
        include: { product: { include: { codes: true, category: true } } }
      });
      if (code) {
        kind = 'PRODUCT';
        productId = code.productId;
      }
    }

    // 4. Guardar el escaneo
    const scan = await this.prisma.scan.create({
      data: {
        rawValue,
        normalizedValue: normalized,
        format: dto.format,
        kind,
        productId,
        vehicleId,
        actorType: actor.type,
        actorId: actor.id,
        clientScanId: dto.clientScanId,
      }
    });

    // Generar alerta si es desconocido (DESPUÉS de crear el scan)
    if (kind === 'UNKNOWN') {
      await this.alertsService.createAlert(
        'UNKNOWN_CODE',
        `Código escaneado no reconocido: ${rawValue}`,
        scan.id
      );
    }

    // 5. Devolver respuesta unificada
    return {
      scanId: scan.id,
      kind,
      rawValue,
      normalizedValue: normalized,
      looksLikeVin: this.isVinFormat(normalized),
      product: kind === 'PRODUCT' && productId ? (await this.prisma.product.findUnique({ where: { id: productId } })) : null,
      vehicle: vehicleData,
      warranty: warrantyData,
    };
  }
}