import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { uuid } from '../uuid';
import { DeviceCredential } from '../models';

export interface StoredRequest { requestId: string; requestSecret: string; }
export interface StoredDeviceInfo { deviceName: string; responsibleName: string; }
export interface OnboardingDraft {
  deviceName: string;
  responsibleName: string;
  note: string;
  photoDataUrl: string | null;
}

const KEYS = {
  INSTALLATION_ID: 'inv.installationId',
  REQUEST: 'inv.request',
  CREDENTIAL: 'inv.credential',
  DEVICE_INFO: 'inv.deviceInfo',
  API_URL_OVERRIDE: 'inv.apiUrlOverride',
  PENDING_QUEUE: 'inv.pendingQueue', // Fase 3 (MOB-15)
    DRAFT: 'inv.onboardingDraft',
} as const;

// Nota: si el profesor exige almacenamiento cifrado, se puede cambiar
// @capacitor/preferences por un plugin "secure storage" tocando solo este archivo.
@Injectable({ providedIn: 'root' })
export class StorageService {
  private async read<T>(key: string): Promise<T | null> {
    const { value } = await Preferences.get({ key });
    if (value == null) return null;
    try { return JSON.parse(value) as T; } catch { return null; }
  }
  private async write(key: string, value: unknown): Promise<void> {
    await Preferences.set({ key, value: JSON.stringify(value) });
  }
  private async remove(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  // MOB-03: identidad persistente de la instalación (nunca debe cambiar)
  async getInstallationId(): Promise<string | null> { return this.read<string>(KEYS.INSTALLATION_ID); }
  async ensureInstallationId(): Promise<string> {
    const existing = await this.getInstallationId();
    if (existing) return existing;
    const id = uuid();
    await this.write(KEYS.INSTALLATION_ID, id);
    return id;
  }

  // Solicitud de acceso (MOB-04/05)
  async getRequest(): Promise<StoredRequest | null> { return this.read<StoredRequest>(KEYS.REQUEST); }
  async saveRequest(request: StoredRequest): Promise<void> { await this.write(KEYS.REQUEST, request); }
  async clearRequest(): Promise<void> { await this.remove(KEYS.REQUEST); }

  // Credencial del dispositivo (MOB-06)
  async getCredential(): Promise<DeviceCredential | null> { return this.read<DeviceCredential>(KEYS.CREDENTIAL); }
  async saveCredential(credential: DeviceCredential): Promise<void> { await this.write(KEYS.CREDENTIAL, credential); }
  async clearCredential(): Promise<void> { await this.remove(KEYS.CREDENTIAL); }

  async getDeviceInfo(): Promise<StoredDeviceInfo | null> { return this.read<StoredDeviceInfo>(KEYS.DEVICE_INFO); }
  async saveDeviceInfo(info: StoredDeviceInfo): Promise<void> { await this.write(KEYS.DEVICE_INFO, info); }

  // Override de URL del servidor (útil cuando cambia la IP en clase)
  async getApiUrlOverride(): Promise<string | null> { return this.read<string>(KEYS.API_URL_OVERRIDE); }
  async saveApiUrlOverride(url: string): Promise<void> { await this.write(KEYS.API_URL_OVERRIDE, url); }
  async clearApiUrlOverride(): Promise<void> { await this.remove(KEYS.API_URL_OVERRIDE); }

    // Borrador del formulario de acceso: sobrevive a reinicios de la app
  async getDraft(): Promise<OnboardingDraft | null> { return this.read<OnboardingDraft>(KEYS.DRAFT); }
  async saveDraft(draft: OnboardingDraft): Promise<void> { await this.write(KEYS.DRAFT, draft); }
  async clearDraft(): Promise<void> { await this.remove(KEYS.DRAFT); }
}