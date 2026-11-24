import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DeviceSessionService } from '../core/services/device-session.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  constructor(public session: DeviceSessionService, private router: Router) {}

  go(path: string): void {
    void this.router.navigateByUrl(path);
  }
}