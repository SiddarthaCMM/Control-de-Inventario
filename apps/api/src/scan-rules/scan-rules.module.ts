import { Module } from '@nestjs/common';
import { ScanRulesController } from './scan-rules.controller';
import { ScanRulesService } from './scan-rules.service';

@Module({
  controllers: [ScanRulesController],
  providers: [ScanRulesService],
})
export class ScanRulesModule {}