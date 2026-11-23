import { Injectable } from '@angular/core';
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerOptions,
  CapacitorBarcodeScannerTypeHint,
} from '@capacitor/barcode-scanner';

export interface ScanOutput { code: string; }

const SCAN_OPTIONS: CapacitorBarcodeScannerOptions = {
  // ALL cubre QR, EAN13, CODE128, PDF417 (facturas con VIN), DataMatrix, etc.
  hint: CapacitorBarcodeScannerTypeHint.ALL,
  scanInstructions: 'Enfoca el código QR, de barras o el VIN',
};

@Injectable({ providedIn: 'root' })
export class ScannerService {
  /**
   * Este plugin NO expone gestión de permisos: solicita el permiso de
   * cámara por sí solo al abrir el escáner. Si ya fue denegado de forma
   * permanente, el escáner fallará y el usuario debe habilitarlo en
   * Ajustes del teléfono.
   */
  async ensurePermission(): Promise<boolean> {
    return true;
  }

  /** Abre el escáner; resuelve con el código leído o null si se cancela. */
  async scanOnce(): Promise<ScanOutput | null> {
    try {
      const result = await CapacitorBarcodeScanner.scanBarcode(SCAN_OPTIONS);

      // La propiedad oficial es ScanResult; el fallback cubre variantes
      const code = String((result as any)?.ScanResult ?? (result as any)?.scanResult ?? '').trim();
      return code ? { code } : null;
    } catch (err) {
      // El botón "Cerrar" o el botón atrás rechazan la promesa: no es error.
      const message = String((err as Error)?.message ?? err ?? '').toLowerCase();
      if (message.includes('cancel') || message.includes('close')) return null;
      throw err;
    }
  }
}