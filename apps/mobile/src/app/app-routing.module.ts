import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { DeviceSessionGuard } from './core/guards/device-session.guard';

const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'onboarding',
    loadChildren: () => import('./pages/onboarding/onboarding.module').then((m) => m.OnboardingPageModule),
  },
  {
    path: 'home',
    canActivate: [DeviceSessionGuard],
    loadChildren: () => import('./home/home.module').then((m) => m.HomePageModule),
  },
  {
    path: 'scan',
    canActivate: [DeviceSessionGuard],
    loadChildren: () => import('./pages/scan/scan.module').then((m) => m.ScanPageModule),
  },
  {
    path: 'products/:id',
    canActivate: [DeviceSessionGuard],
    loadChildren: () => import('./pages/product-detail/product-detail.module').then((m) => m.ProductDetailPageModule),
  },
  {
    path: 'settings',
    //canActivate: [DeviceSessionGuard],
    loadChildren: () => import('./pages/settings/settings.module').then((m) => m.SettingsPageModule),
  },
  // Fase 2 (se agregan cuando existan esas páginas):
  // { path: 'movements/history', ... }
  // { path: 'vehicles/vin/:vin', ... }
  // Fase 3:
  // { path: 'pending', ... }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule],
})
export class AppRoutingModule {}