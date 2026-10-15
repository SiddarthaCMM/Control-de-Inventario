import { Controller, Get, Post, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MovementsService } from './movements.service';
import { CreateMovementDto } from './dto/create-movement.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Movements')
@ApiBearerAuth()
@Controller('movements')
export class MovementsController {
  constructor(private readonly service: MovementsService) {}

  @Post()
  @Roles('ADMIN', 'SUPERADMIN', 'OPERATOR')
  @RequireScopes('MOVEMENT_ENTRY', 'MOVEMENT_EXIT')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Registrar entrada o salida' })
  create(@Body() dto: CreateMovementDto, @Req() req: any) {
    // El actor se obtiene del JWT
    return this.service.create(dto, { id: req.user.id, type: 'USER' });
  }

  @Get()
  @ApiOperation({ summary: 'Listar movimientos' })
  @ApiQuery({ name: 'productId', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @Query('productId') productId?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll({
      productId, type,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener movimiento por ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }
}