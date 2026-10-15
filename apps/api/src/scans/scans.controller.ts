import { Controller, Post, Body, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ScansService } from './scans.service';
import { ScanDto } from './dto/scan.dto';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Scans')
@ApiBearerAuth()
@Controller('scans')
export class ScansController {
  constructor(private readonly service: ScansService) {}

  @Post('interpret')
  @RequireScopes('SCAN')
  @ApiOperation({ summary: 'Interpretar código escaneado (Productos o VIN)' })
  interpret(@Body() dto: ScanDto, @Req() req: any) {
    return this.service.interpret(dto, req.user);
  }
}