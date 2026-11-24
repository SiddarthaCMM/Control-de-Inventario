import { Component, NgZone, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { environment } from '../../../environments/environment';
import { DeviceSessionService } from '../../core/services/device-session.service';
import { StorageService } from '../../core/services/storage.service';
import { apiErrorMessage } from '../../core/services/api-error';

@Component({
  selector: 'app-onboarding',
  templateUrl: './onboarding.page.html',
  styleUrls: ['./onboarding.page.scss'],
  standalone: false,
})
export class OnboardingPage implements OnDestroy {
  form: FormGroup;
  submitting = false;
  checking = false;
  photoPreview: string | null = null;
  photoBlob: Blob | null = null;
  requestId: string | null = null;

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private fb: FormBuilder,
    public session: DeviceSessionService,
    private storage: StorageService,
    private zone: NgZone,
    private toastCtrl: ToastController,
    private router: Router,
  ) {
    this.form = this.fb.group({
      deviceName: ['', [Validators.required, Validators.maxLength(80)]],
      responsibleName: ['', [Validators.required, Validators.maxLength(120)]],
      note: [''],
    });

    void this.restoreDraft(); // recupera el borrador si Android reinició la app

    void this.session.ready.then(async () => {
      if (this.session.state === 'active') {
        void this.router.navigateByUrl('/home', { replaceUrl: true });
        return;
      }
      this.requestId = await this.session.currentRequestId();
      if (this.session.state === 'pending') this.startPolling();
    });
  }

  get pollSeconds(): number { return environment.requestPollingMs / 1000; }

  goSettings(): void {
    console.log('[onboarding] navegando a /settings');
    void this.router.navigateByUrl('/settings');
  }

  // ---------- Borrador persistente ----------
  private async restoreDraft(): Promise<void> {
    const draft = await this.storage.getDraft();
    if (!draft) return;
    this.form.patchValue({
      deviceName: draft.deviceName || '',
      responsibleName: draft.responsibleName || '',
      note: draft.note || '',
    });
    if (draft.photoDataUrl) {
      this.photoPreview = draft.photoDataUrl;
      this.photoBlob = this.dataUrlToBlob(draft.photoDataUrl, 'image/jpeg');
      console.log('[onboarding] borrador restaurado (con foto)');
    }
  }

  private async saveDraft(): Promise<void> {
    const value = this.form.value;
    await this.storage.saveDraft({
      deviceName: String(value.deviceName ?? ''),
      responsibleName: String(value.responsibleName ?? ''),
      note: String(value.note ?? ''),
      photoDataUrl: this.photoPreview,
    });
  }

  // ---------- Foto OBLIGATORIA (la API la exige: "La fotografía es obligatoria") ----------
  async pickPhoto(source: 'camera' | 'gallery'): Promise<void> {
    await this.saveDraft(); // por si Android mata la app mientras la cámara está abierta
    try {
      const photo = await Camera.getPhoto({
        quality: 60,
        width: 1024,
        resultType: CameraResultType.DataUrl,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        saveToGallery: source === 'camera', // respaldo: la foto queda en la galería del teléfono
      });
      console.log('[onboarding] foto recibida:', photo.dataUrl ? 'OK, tamaño ' + photo.dataUrl.length : 'SIN DATOS');
      if (!photo.dataUrl) return;
      this.zone.run(() => {
        this.photoPreview = photo.dataUrl!;
        this.photoBlob = this.dataUrlToBlob(photo.dataUrl!, 'image/jpeg');
      });
      await this.saveDraft();
    } catch (err) {
      console.error('[onboarding] error al obtener foto:', err);
    }
  }

  private dataUrlToBlob(dataUrl: string, mime: string): Blob {
    const base64 = dataUrl.split(',')[1] ?? '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  // ---------- MOB-04 ----------
  async submit(): Promise<void> {
    if (this.form.invalid || this.submitting) return;
    if (!this.photoBlob) {
      this.showToast('La fotografía es obligatoria. Tómala o elige una de la galería.', 'warning');
      return;
    }
    const value = this.form.value;
    this.submitting = true;
    try {
      await this.session.submitAccessRequest({
        deviceName: String(value.deviceName ?? '').trim(),
        responsibleName: String(value.responsibleName ?? '').trim(),
        note: value.note ? String(value.note).trim() : undefined,
        photo: this.photoBlob,
      });
      await this.storage.clearDraft();
      this.requestId = await this.session.currentRequestId();
      this.showToast('Solicitud enviada. Espera la aprobación de un administrador.', 'success');
      this.startPolling();
    } catch (err) {
      this.showToast(apiErrorMessage(err), 'danger');
    } finally {
      this.submitting = false;
    }
  }

  // ---------- MOB-05 ----------
  startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => void this.checkStatus(true), environment.requestPollingMs);
    void this.checkStatus(true);
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  ngOnDestroy(): void { this.stopPolling(); }

  async checkStatus(silent: boolean): Promise<void> {
    if (this.checking || this.session.state !== 'pending') return;
    this.checking = true;
    try {
      const result = await this.session.checkRequestStatus();
      if (result === 'APPROVED') {
        this.stopPolling();
        this.showToast('Solicitud aprobada. Credencial recibida.', 'success');
        void this.router.navigateByUrl('/home', { replaceUrl: true });
      } else if (result === 'REJECTED') {
        this.stopPolling();
        if (!silent) this.showToast('La solicitud fue rechazada.', 'danger');
      } else if (!silent) {
        this.showToast('La solicitud sigue pendiente.', 'medium');
      }
    } catch (err) {
      if (!silent) this.showToast(apiErrorMessage(err), 'danger');
    } finally {
      this.checking = false;
    }
  }

  async newRequest(): Promise<void> {
    await this.session.resetForNewRequest();
    this.requestId = null;
    this.photoPreview = null;
    this.photoBlob = null;
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 3500, color, position: 'bottom' });
    await toast.present();
  }
}