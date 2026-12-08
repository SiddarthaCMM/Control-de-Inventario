import { ApplicationRef, Injectable, NgZone } from '@angular/core';
import axios, { AxiosInstance } from 'axios';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService } from './storage.service';
import { ApiError, toApiError } from './api-error';

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http: AxiosInstance;

  readonly sessionInvalid$ = new Subject<{ code: string; message: string }>();
  readonly ready: Promise<void>;

  constructor(
    private storage: StorageService,
    private zone: NgZone,
    private appRef: ApplicationRef,
  ) {
    this.http = axios.create({
      baseURL: environment.apiUrl,
      timeout: environment.requestTimeoutMs,
    });

    this.ready = this.loadBaseUrlOverride();
    // Despierta la API en cuanto abre la app, para que la primera acción del usuario no espere.
    void this.ready.then(() => this.warmUp());

    this.http.interceptors.request.use(async (config) => {
      const credential = await this.storage.getCredential();
      if (credential) {
        config.headers.set('Authorization', `Device ${credential.credential}`);
      }
      return config;
    });

    this.http.interceptors.response.use(
      (response) => response,
      (error) => {
        const apiError: ApiError = toApiError(error);
        if (apiError.code === 'DEVICE_REVOKED' || apiError.code === 'CREDENTIAL_EXPIRED') {
          this.zone.run(() => this.sessionInvalid$.next({ code: apiError.code, message: apiError.message }));
        }
        throw apiError;
      },
    );
  }

  get baseUrl(): string { return String(this.http.defaults.baseURL); }

  async setBaseUrlOverride(url: string | null): Promise<void> {
    if (url) {
      this.http.defaults.baseURL = url;
      await this.storage.saveApiUrlOverride(url);
    } else {
      this.http.defaults.baseURL = environment.apiUrl;
      await this.storage.clearApiUrlOverride();
    }
  }

  /** GET /health sin esperar el resultado: solo para que Render arranque el servicio. */
  warmUp(): void {
    this.http.get('/health').catch(() => undefined);
  }

  private async loadBaseUrlOverride(): Promise<void> {
    const override = await this.storage.getApiUrlOverride();
    if (override) this.http.defaults.baseURL = override;
  }

  private unwrap<T>(body: unknown): T {
    if (
      body !== null &&
      typeof body === 'object' &&
      'success' in body &&
      (body as { success?: unknown }).success === true &&
      'data' in body
    ) {
      return (body as { data: T }).data;
    }
    return body as T;
  }

  /**
   * Fuerza el repintado al terminar cada request (éxito o error).
   * El setTimeout deja correr primero los .then/.catch de las páginas
   * y después refresca la vista; funciona con zonas y en modo zoneless.
   */
  private track<T>(p: Promise<T>): Promise<T> {
    const done = () => setTimeout(() => {
      try {
        this.appRef.tick();
        window.dispatchEvent(new Event('resize'));
      } catch (e) {
        console.error('[api-client] tick falló:', e);
      }
    }, 0);
    return p.then(
      (v) => { done(); return v; },
      (e) => { done(); throw e; },
    );
  }

  get<T>(url: string, config = {}): Promise<T> {
    return this.track(this.http.get<unknown>(url, config).then((r) => this.unwrap<T>(r.data)));
  }
  post<T>(url: string, body?: unknown, config = {}): Promise<T> {
    return this.track(this.http.post<unknown>(url, body, config).then((r) => this.unwrap<T>(r.data)));
  }
  patch<T>(url: string, body?: unknown, config = {}): Promise<T> {
    return this.track(this.http.patch<unknown>(url, body, config).then((r) => this.unwrap<T>(r.data)));
  }
}