import { Module } from '@nestjs/common';
import { MovementsController } from './movements.controller';
import { MovementsService } from './movements.service';

@Module({
  controllers: [MovementsController],
  providers: [MovementsService],
  exports: [MovementsService], // Exportar para que ProductsController lo use
})
export class MovementsModule {}