import { Controller, Get, Post, Body, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MovementsService } from '../movements/movements.service';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(
    private readonly service: ProductsService,
    private readonly movementsService: MovementsService
  ) {}

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear producto (Admin)' })
  create(@Body() dto: CreateProductDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Listar productos' })
  // Agregamos estos decoradores para decirle a Swagger que son opcionales:
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('q') q?: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll({
      q, categoryId, status,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20
    });
  }

  @Get('by-code/:value')
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Buscar producto por código' })
  findByCode(@Param('value') value: string) {
    return this.service.findByCode(value);
  }

  @Get(':id')
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Obtener producto por ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Editar producto (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/inactivate')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Inactivar producto (Admin)' })
  inactivate(@Param('id') id: string) {
    return this.service.inactivate(id);
  }

  @Get(':id/stock')
  @ApiOperation({ summary: 'Obtener existencias de un producto' })
  getStock(@Param('id') id: string) {
    return this.movementsService.getProductStock(id);
  }
}