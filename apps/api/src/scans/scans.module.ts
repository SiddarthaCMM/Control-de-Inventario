import { Module } from '@nestjs/common';
import { ScansController } from './scans.controller';
import { ScansService } from './scans.service';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { WarrantyModule } from '../warranty/warranty.module';

@Module({
  imports: [VehiclesModule, WarrantyModule], 
  controllers: [ScansController],
  providers: [ScansService],
  exports: [ScansService],
})
export class ScansModule {}