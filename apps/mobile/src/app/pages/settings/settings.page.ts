import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { DeviceSessionService } from '../../core/services/device-session.service';
import { ApiClientService } from '../../core/services/api-client.service';
import { StorageService } from '../../core/services/storage.service';
import { apiErrorMessage } from '../../core/services/api-error';
import { toApiError } from '../../core/services/api-error';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: false, 
})
export class SettingsPage implements OnInit {
  apiUrl = '';
  installationId: string | null = null;
  renewing = false;

  constructor(
    public session: DeviceSessionService,
    private apiClient: ApiClientService,
    private storage: StorageService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.apiUrl = this.apiClient.baseUrl;
    void this.storage.getInstallationId().then((id) => (this.installationId = id));
  }

  get expiresAtLabel(): string {
    return this.session.credential
      ? new Date(this.session.credential.expiresAt).toLocaleString('es-MX')
      : '—';
  }

  get daysLeft(): number | null {
    if (!this.session.credential) return null;
    return Math.ceil((new Date(this.session.credential.expiresAt).getTime() - Date.now()) / 86_400_000);
  }

  async saveUrl(): Promise<void> {
    const url = this.apiUrl.trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/.test(url)) {
      await this.showToast('La URL debe iniciar con http:// o https://', 'warning');
      return;
    }
    await this.apiClient.setBaseUrlOverride(url);
    this.apiUrl = url;
    await this.showToast('URL del servidor actualizada.', 'success');
    
  }

    testing = false;

  async testConnection(): Promise<void> {
    if (this.testing) return;
    this.testing = true;
    try {
      await this.apiClient.get('/health');
      this.showToast('✓ Conexión OK — el servidor respondió', 'success', 6000);
    } catch (err) {
      const e = toApiError(err);
      console.error('[testConnection]', err);
      this.showToast(`✗ ${e.code}: ${e.message}`, 'danger', 6000);
    } finally {
      this.testing = false;
    }
  }
  

  async resetUrl(): Promise<void> {
    await this.apiClient.setBaseUrlOverride(null);
    this.apiUrl = this.apiClient.baseUrl;
    await this.showToast('URL restaurada a la de compilación.', 'success');
  }

  async renew(): Promise<void> {
    if (this.renewing) return;
    this.renewing = true;
    try {
      await this.session.renewCredential();
      await this.showToast('Credencial renovada.', 'success');
    } catch (err) {
      await this.showToast(apiErrorMessage(err), 'danger');
    } finally {
      this.renewing = false;
    }
  }

  forgetSession(): void {
    void this.alertCtrl.create({
      header: '¿Olvidar sesión?',
      message: 'Se borra la credencial de este teléfono. Para recuperar el acceso hay que aprobar una nueva solicitud desde la web.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Olvidar', role: 'destructive', handler: () => void this.doForget() },
      ],
    }).then((alert) => alert.present());
  }

  private async doForget(): Promise<void> {
    await this.session.resetForNewRequest();
    void this.router.navigateByUrl('/onboarding', { replaceUrl: true });
  }

    private async showToast(message: string, color: string, duration = 3500): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration, color, position: 'bottom' });
    await toast.present();
  }
}