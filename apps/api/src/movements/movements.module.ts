import { Module } from '@nestjs/common';
import { MovementsController } from './movements.controller';
import { MovementsService } from './movements.service';
import { ApprovalsController } from './approvals.controller';

@Module({
  controllers: [MovementsController, ApprovalsController],
  providers: [MovementsService],
  exports: [MovementsService], // Exportar para que ProductsController lo use
})
export class MovementsModule {}