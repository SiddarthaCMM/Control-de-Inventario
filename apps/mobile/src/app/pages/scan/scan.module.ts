import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { ScanPage } from './scan.page';
import { ScanPageRoutingModule } from './scan-routing.module';

@NgModule({
  imports: [
    CommonModule,
    // FormsModule es OBLIGATORIO aquí: la captura manual usa [(ngModel)]
    FormsModule,
    IonicModule,
    ScanPageRoutingModule
  ],
  declarations: [ScanPage]
})
export class ScanPageModule {}