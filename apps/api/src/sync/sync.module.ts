import { Module } from '@nestjs/common';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';
import { ScansModule } from '../scans/scans.module';
import { MovementsModule } from '../movements/movements.module';
import { IdempotencyModule } from '../idempotency/idempotency.module';

@Module({
  imports: [ScansModule, MovementsModule, IdempotencyModule],
  controllers: [SyncController],
  providers: [SyncService],
})
export class SyncModule {}