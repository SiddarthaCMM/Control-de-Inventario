import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { DeviceSessionService } from '../services/device-session.service';

@Injectable({ providedIn: 'root' })
export class DeviceSessionGuard implements CanActivate {
  constructor(private session: DeviceSessionService, private router: Router) {}

  async canActivate(): Promise<boolean | UrlTree> {
    await this.session.ready;
    if (this.session.state === 'active') return true;
    return this.router.parseUrl('/onboarding');
  }
}