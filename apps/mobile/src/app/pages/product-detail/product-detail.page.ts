import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { InventoryApiService } from '../../core/services/inventory-api.service';
import { DeviceSessionService } from '../../core/services/device-session.service';
import { apiErrorMessage } from '../../core/services/api-error';
import { Product, SCOPES } from '../../core/models';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  standalone: false,
})
export class ProductDetailPage implements OnInit {
  product: Product | null = null;
  loading = true;
  errorMessage: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private api: InventoryApiService,
    public session: DeviceSessionService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) void this.load(id);
    });
  }

  async load(id: string): Promise<void> {
    this.loading = true;
    this.errorMessage = null;
    try {
      this.product = await this.api.getProduct(id);
    } catch (err) {
      this.errorMessage = apiErrorMessage(err);
    } finally {
      this.loading = false;
      this.cdr.detectChanges(); // ←
    }
  }

  // Suma las existencias de todas las ubicaciones (la API devuelve stock[])
  stockTotal(product: Product | null | undefined): number {
    return (product?.stock ?? []).reduce((sum, s) => sum + (s.quantity ?? 0), 0);
  }

  // ---------- MOB-10: entradas y salidas ----------
  canMove(type: 'ENTRY' | 'EXIT'): boolean {
    return this.session.hasScope(type === 'ENTRY' ? SCOPES.MOVEMENT_ENTRY : SCOPES.MOVEMENT_EXIT);
  }

  askMovement(type: 'ENTRY' | 'EXIT'): void {
    const product = this.product;
    if (!product) return;
    if (!this.canMove(type)) {
      this.showToast('Este dispositivo no tiene el permiso para registrar ' +
        (type === 'ENTRY' ? 'entradas' : 'salidas') + '.', 'warning');
      return;
    }

    void this.alertCtrl.create({
      header: type === 'ENTRY' ? 'Registrar entrada' : 'Registrar salida',
      message: `${product.name} — existencias actuales: ${this.stockTotal(product)}`,
      inputs: [{ name: 'quantity', type: 'number', min: 1, placeholder: 'Cantidad (entero mayor a 0)' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Registrar',
          handler: (data) => {
            const quantity = Number(data?.quantity);
            if (!Number.isInteger(quantity) || quantity <= 0) {
              this.showToast('La cantidad debe ser un entero mayor a 0.', 'warning');
              return false; // no cierra el diálogo
            }
            void this.createMovement(product.id, type, quantity);
            return true;
          },
        },
      ],
    }).then((alert) => alert.present());
  }

  private async createMovement(productId: string, type: 'ENTRY' | 'EXIT', quantity: number): Promise<void> {
    try {
      await this.api.createMovement({ productId, type, quantity });
      this.showToast(type === 'ENTRY' ? 'Entrada registrada.' : 'Salida registrada.', 'success');
      await this.load(productId);
    } catch (err) {
      // Aquí cae INSUFFICIENT_STOCK con el detalle de disponibles (MOB-12)
      this.showToast(apiErrorMessage(err), 'danger');
    }
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 3500, color, position: 'bottom' });
    await toast.present();
  }
}