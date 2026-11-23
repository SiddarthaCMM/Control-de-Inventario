import { Component, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController } from '@ionic/angular';
import { ScannerService } from '../../core/services/scanner.service';
import { InventoryApiService } from '../../core/services/inventory-api.service';
import { apiErrorMessage } from '../../core/services/api-error';
import { Product, ScanInterpretation, WarrantyInfo } from '../../core/models';


@Component({
  selector: 'app-scan',
  templateUrl: './scan.page.html',
  styleUrls: ['./scan.page.scss'],
  standalone: false,
  
})

export class ScanPage {
  busy = false;
  manualCode = '';
  result: ScanInterpretation | null = null;
  errorMessage: string | null = null;

  constructor(
    private scanner: ScannerService,
    private api: InventoryApiService,
    private loadingCtrl: LoadingController,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  async startScan(): Promise<void> {
    this.result = null;
    this.errorMessage = null;
    

    const granted = await this.scanner.ensurePermission();
    if (!granted) {
      this.errorMessage = 'La app necesita permiso de cámara para escanear. Concédelo en los ajustes del teléfono.';
      return;
    }

    try {
      const scanned = await this.scanner.scanOnce();
      if (!scanned) return; // se cerró el escáner sin leer nada
      await this.interpret(scanned.code);
    } catch (err) {
      console.error('[scan] error al escanear:', err);
      this.errorMessage = apiErrorMessage(err);
    }
  }

  /** Captura manual (p. ej. VIN grabado en el chasis sin etiqueta). */
  async submitManual(): Promise<void> {
    const code = this.manualCode.trim().toUpperCase();
    if (!code || this.busy) return;
    this.manualCode = '';
    await this.interpret(code);
  }

  private async interpret(code: string): Promise<void> {
    this.busy = true;
    const loading = await this.loadingCtrl.create({ message: 'Consultando…', duration: 10000 });
    await loading.present();
    try {
      this.result = await this.api.interpretScan(code);
      console.log('[scan] interpret OK:', this.result);
    } catch (err) {
      console.error('[scan] error al interpretar:', err);
      this.result = null;
      this.errorMessage = apiErrorMessage(err);
    } finally {
      this.busy = false;
      this.cdr.detectChanges(); // ← repinta la página ya, sin esperar a nada
      await loading.dismiss().catch(() => {});
    }
  }

  // Suma las existencias de todas las ubicaciones (la API devuelve stock[])
  stockTotal(product: Product | null | undefined): number {
    return (product?.stock ?? []).reduce((sum, s) => sum + (s.quantity ?? 0), 0);
  }

  openProduct(id: string | null | undefined): void {
    if (id) void this.router.navigate(['/products', id]);
  }

  // El estado de la garantía SIEMPRE lo calcula el servidor (regla de oro)
  warrantyLabel(warranty: WarrantyInfo | null | undefined): string {
    switch (warranty?.status) {
      case 'ACTIVE': return 'Vigente';
      case 'EXPIRED': return 'Vencida';
      case 'VOIDED': return 'Anulada';
      default: return 'Sin aplicar';
    }
  }

  warrantyColor(warranty: WarrantyInfo | null | undefined): string {
    switch (warranty?.status) {
      case 'ACTIVE': return 'success';
      case 'EXPIRED': return 'warning';
      case 'VOIDED': return 'medium';
      default: return '';
    }
  }

  vehicleStatusLabel(status: string | null | undefined): string {
    switch (status) {
      case 'IN_STOCK': return 'En inventario';
      case 'SOLD': return 'Vendida';
      case 'RETURNED': return 'Devuelta';
      case 'TRANSFERRED': return 'Transferida';
      default: return status || '—';
    }
  }
}