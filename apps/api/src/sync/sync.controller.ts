import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { SyncBatchDto } from './dto/sync-batch.dto';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly service: SyncService) {}

  @Post('batch')
  @RequireScopes('SCAN', 'MOVEMENT_ENTRY', 'MOVEMENT_EXIT')
  @ApiOperation({ summary: 'Sincronizar lote offline (Dispositivo)' })
  syncBatch(@Body() dto: SyncBatchDto, @Req() req: any) {
    return this.service.syncBatch(dto, req.user);
  }
}