import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ProductDetailPage } from './product-detail.page';
import { ProductDetailPageRoutingModule } from './product-detail-routing.module';

@NgModule({
  imports: [
    CommonModule,
    // No necesita FormsModule: la cantidad se captura con AlertController
    IonicModule,
    ProductDetailPageRoutingModule
  ],
  declarations: [ProductDetailPage]
})
export class ProductDetailPageModule {}