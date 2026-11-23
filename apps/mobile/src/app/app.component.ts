import { Component } from '@angular/core';
import { DeviceSessionService } from './core/services/device-session.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  // Inyectar el servicio fuerza su inicialización al arrancar
  // (identidad de instalación, credencial y estado de sesión).
  constructor(private session: DeviceSessionService) {}
}