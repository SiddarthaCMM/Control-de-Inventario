import { Injectable } from '@angular/core';
import { ApiClientService } from './api-client.service';
import { uuid } from '../uuid';
import { Movement, Paginated, Product, ScanInterpretation, VehicleSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class InventoryApiService {
  constructor(private api: ApiClientService) {}

  // MOB-08 · API-13 + API-32 (un escaneo NUNCA modifica existencias: regla de oro)
  interpretScan(code: string): Promise<ScanInterpretation> {
    return this.api.post<ScanInterpretation>('/scans/interpret', { rawValue: code });
  }

  // MOB-09 · API-07
  getProduct(id: string): Promise<Product> {
    return this.api.get<Product>(`/products/${id}`);
  }

  getProductByCode(value: string): Promise<Product> {
    return this.api.get<Product>(`/products/by-code/${encodeURIComponent(value)}`);
  }

  // MOB-10 · API-12, con Idempotency-Key (API-11)
  createMovement(input: {
    productId: string;
    type: 'ENTRY' | 'EXIT';
    quantity: number;
    reason?: string; // la API rechaza campos que no conoce: se llama reason, no note
  }): Promise<Movement> {
    return this.api.post<Movement>('/movements', input, {
      headers: { 'Idempotency-Key': uuid() },
    });
  }

  // MOB-11 · API-12 (la pantalla de historial llega en Fase 2)
  getMovements(params: { page?: number; limit?: number; productId?: string; type?: string } = {}):
    Promise<Paginated<Movement>> {
    return this.api.get<Paginated<Movement>>('/movements', { params });
  }

  // MOB-21 · API-30 / API-31 (pantalla completa en Fase 2)
  getVehicleByVin(vin: string): Promise<VehicleSummary> {
    return this.api.get<VehicleSummary>(`/vehicles/by-vin/${encodeURIComponent(vin)}`);
  }

  getVehicleWarranty(vehicleId: string): Promise<unknown> {
    return this.api.get(`/vehicles/${vehicleId}/warranty`);
  }

  openWarrantyClaim(vehicleId: string, input: {
    description: string; // la API solo acepta la descripción (mínimo 10 caracteres)
  }): Promise<unknown> {
    return this.api.post(`/vehicles/${vehicleId}/warranty/claims`, input, {
      headers: { 'Idempotency-Key': uuid() },
    });
  }
}