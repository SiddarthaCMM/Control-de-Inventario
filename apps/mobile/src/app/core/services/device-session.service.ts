import { Injectable, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiClientService } from './api-client.service';
import { StorageService } from './storage.service';
import {
  DeviceCredential, DeviceRequestCreated, RequestStatusResponse, SessionState,
} from '../models';

@Injectable({ providedIn: 'root' })
export class DeviceSessionService {
  state: SessionState = 'new';
  credential: DeviceCredential | null = null;
  deviceInfo: { deviceName: string; responsibleName: string } | null = null;
  rejectionReason: string | null = null;
  deliveredButMissing = false;  // aprobada pero la credencial se perdió localmente
  lastNotice: string | null = null;

  readonly ready: Promise<void>;

  constructor(
    private api: ApiClientService,
    private storage: StorageService,
    private router: Router,
    private zone: NgZone,
  ) {
    this.ready = this.initialize();
    this.api.sessionInvalid$.subscribe((event) => void this.onSessionInvalid(event));
  }

  private async initialize(): Promise<void> {
    await this.api.ready;
    this.credential = await this.storage.getCredential();
    this.deviceInfo = await this.storage.getDeviceInfo();
    if (this.credential) {
      this.setState(this.isExpired(this.credential) ? 'expired' : 'active');
      return;
    }
    const request = await this.storage.getRequest();
    this.setState(request ? 'pending' : 'new');
  }

  private setState(state: SessionState): void {
    this.zone.run(() => (this.state = state));
  }

  isExpired(credential: DeviceCredential | null = this.credential): boolean {
    return !!credential && new Date(credential.expiresAt).getTime() <= Date.now();
  }

  expiresSoon(): boolean {
    if (!this.credential) return false;
    const msLeft = new Date(this.credential.expiresAt).getTime() - Date.now();
    return msLeft > 0 && msLeft < environment.renewalWindowDays * 24 * 60 * 60 * 1000;
  }

  hasScope(scope: string): boolean {
    return this.state === 'active' && !!this.credential?.scopes.includes(scope);
  }

  async currentRequestId(): Promise<string | null> {
    const request = await this.storage.getRequest();
    return request?.requestId ?? null;
  }

  // ---------- MOB-04: enviar solicitud de acceso ----------
  async submitAccessRequest(input: {
    deviceName: string;
    responsibleName: string;
    note?: string;
    photo?: Blob | null;
  }): Promise<void> {
    const installationId = await this.storage.ensureInstallationId();

    const form = new FormData();
    form.append('installationId', installationId);
    form.append('deviceName', input.deviceName);
    form.append('responsibleName', input.responsibleName);
    if (input.note) form.append('note', input.note);
    if (input.photo) form.append('photo', input.photo, 'photo.jpg');

    const response = await this.api.post<DeviceRequestCreated>('/devices/requests', form);

    await this.storage.saveRequest({ requestId: response.requestId, requestSecret: response.requestSecret });
    const deviceInfo = { deviceName: input.deviceName, responsibleName: input.responsibleName };
    await this.storage.saveDeviceInfo(deviceInfo);
    this.deviceInfo = deviceInfo;
    this.rejectionReason = null;
    this.deliveredButMissing = false;
    this.lastNotice = null;
    this.setState('pending');
  }

  // ---------- MOB-05: consultar estado; la credencial llega UNA sola vez ----------
  async checkRequestStatus(): Promise<'PENDING' | 'APPROVED' | 'REJECTED' | 'DELIVERED'> {
    const request = await this.storage.getRequest();
    if (!request) {
      this.setState('new');
      return 'PENDING';
    }

    try {
      const response = await this.api.get<RequestStatusResponse>(
        `/devices/requests/${request.requestId}/status`,
        { headers: { 'X-Request-Secret': request.requestSecret } },
      );

      if (response.status === 'PENDING') {
        this.setState('pending');
        return 'PENDING';
      }

      if (response.status === 'REJECTED') {
        this.rejectionReason = response.reason ?? response.rejectionReason ?? null;
        this.setState('rejected');
        return 'REJECTED';
      }

      if (response.credential && response.expiresAt) {
        const credential: DeviceCredential = {
          credential: response.credential,
          expiresAt: response.expiresAt,
          scopes: response.scopes ?? [],
        };
        await this.storage.saveCredential(credential);
        this.credential = credential;
        await this.storage.clearRequest();
        this.lastNotice = null;
        this.setState('active');
        return 'APPROVED';
      }

      this.deliveredButMissing = true;
      this.setState('pending');
      return 'DELIVERED';
    } catch (err) {
      if ((err as { code?: string })?.code === 'CONFLICT') {
        // API-09: la credencial ya fue entregada antes
        this.deliveredButMissing = true;
        this.setState('pending');
        return 'DELIVERED';
      }
      throw err;
    }
  }

  // ---------- MOB-06: renovación ----------
  async renewCredential(): Promise<void> {
    const response = await this.api.post<{ credential: string; expiresAt: string; scopes?: string[] }>(
      '/devices/credential/renew',
      {},
    );
    const credential: DeviceCredential = {
      credential: response.credential,
      expiresAt: response.expiresAt,
      scopes: response.scopes ?? this.credential?.scopes ?? [],
    };
    await this.storage.saveCredential(credential);
    this.credential = credential;
    this.setState('active');
  }

  async resetForNewRequest(): Promise<void> {
    await this.storage.clearCredential();
    await this.storage.clearRequest();
    this.credential = null;
    this.rejectionReason = null;
    this.deliveredButMissing = false;
    this.setState('new');
  }

  // Revocación o expiración detectada por la API
  private async onSessionInvalid(event: { code: string; message: string }): Promise<void> {
    await this.storage.clearCredential();
    await this.storage.clearRequest();
    this.credential = null;
    this.rejectionReason = event.message;
    this.lastNotice = event.code === 'DEVICE_REVOKED'
      ? 'El acceso de este dispositivo fue revocado por un administrador.'
      : 'La credencial de este dispositivo expiró.';
    this.setState(event.code === 'CREDENTIAL_EXPIRED' ? 'expired' : 'new');
    this.zone.run(() => void this.router.navigate(['/onboarding'], { replaceUrl: true }));
  }
}