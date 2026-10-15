import { Global, Module } from '@nestjs/common';
import { BusinessRulesService } from './business-rules.service';
import { BusinessRulesController } from './business-rules.controller';

@Global()
@Module({
  controllers: [BusinessRulesController],
  providers: [BusinessRulesService],
  exports: [BusinessRulesService],
})
export class BusinessRulesModule {}