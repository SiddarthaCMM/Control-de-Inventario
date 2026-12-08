// Modelos compartidos. Las formas exactas las define apps/api/docs/api-contract.md:
// si algo no coincide, se ajusta SOLO aquí y en los servicios.

export type SessionState = 'new' | 'pending' | 'rejected' | 'active' | 'expired';

export const SCOPES = {
  SCAN: 'SCAN',
  PRODUCT_READ: 'PRODUCT_READ',
  MOVEMENT_ENTRY: 'MOVEMENT_ENTRY',
  MOVEMENT_EXIT: 'MOVEMENT_EXIT',
  MOVEMENT_TRANSFER: 'MOVEMENT_TRANSFER',
  HISTORY_READ: 'HISTORY_READ',
  VEHICLE_READ: 'VEHICLE_READ',
  WARRANTY_READ: 'WARRANTY_READ',
  WARRANTY_CLAIM: 'WARRANTY_CLAIM',
} as const;

export interface DeviceCredential {
  credential: string;
  expiresAt: string;
  scopes: string[];
}

export interface DeviceRequestCreated {
  requestId: string;
  requestSecret: string;
  status: string;
}

export interface RequestStatusResponse {
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  credential?: string;   // solo viaja UNA vez tras la aprobación (API-09)
  expiresAt?: string;
  scopes?: string[];
  rejectionReason?: string | null;
  reason?: string | null;        // nombre con el que la API lo envía hoy
}

export interface ProductCode {
  id: string;
  value: string;
  format: string | null;
  kind: string;
}
export interface ProductStock {
  productId: string;
  locationId: string;
  quantity: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  partNumber: string | null;
  description: string | null;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  codes: ProductCode[];
  status: string;
  minStock: number | null;
  cost: number | null;
  price: number | null;
  warrantyMonths: number | null;
  stock?: ProductStock[];      // ← totalStock y stockByLocation se eliminan
  createdAt: string;
  updatedAt: string;
}

export interface Movement {
  id: string;
  type: 'ENTRY' | 'EXIT' | 'ADJUSTMENT' | 'TRANSFER';
  quantity: number;
  productId: string;
  productName?: string;
  productSku?: string;
  locationName?: string;
  note?: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

/** Respuesta de POST /scans/interpret (verificar contra api-contract.md) */
export interface ScanInterpretation {
  scanId: string;
  kind: 'PRODUCT' | 'VEHICLE' | 'UNKNOWN';
  rawValue: string;
  normalizedValue: string;
  looksLikeVin: boolean;
  product: Product | null;
  vehicle: Vehicle | null;
  warranty: WarrantyInfo | null;
}

export interface VehicleSummary {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  status: string;
  locationName: string | null;
  modelStock?: number;          // unidades IN_STOCK del mismo modelo
  warrantyStatus?: string;      // ACTIVE | EXPIRED | VOIDED | sin aplicar
  warrantyExpiresAt?: string | null;
}

export interface VehicleEvent {
  id: string;
  type: string;
  reason: string | null;
  occurredAt: string;
}

export interface Vehicle {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  locationId: string | null;
  status: string;            // IN_STOCK | SOLD | ...
  soldAt: string | null;
  warrantyStartDate: string | null;
  warrantyMonths: number | null;
  coverage: string | null;
  modelStock: number;        // unidades IN_STOCK del mismo modelo
  customerName?: string | null; // sensible: solo con WARRANTY_READ (Fase 2)
  events: VehicleEvent[];
}

export interface WarrantyInfo {
  status: string;            // ACTIVE | EXPIRED | VOIDED | ...
  startDate: string | null;
  expiresAt: string | null;
  daysRemaining: number | null;
  coverage: string | null;
  voidedReason: string | null;
  openClaims: number;
}

