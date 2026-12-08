import { Controller, Get, Post, Body, Patch, Param, Query, Req, UseGuards, Put } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MovementsService } from '../movements/movements.service';
import { RequireScopes } from '../auth/scopes.decorator';
import { SetCompatibilityDto } from './dto/set-compatibility.dto';
import { ProductIntakeDto } from './dto/product-intake.dto';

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
  @RequireScopes('PRODUCT_CREATE')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear producto (Admin o PRODUCT_CREATE)' })
  create(@Body() dto: CreateProductDto) {
    return this.service.create(dto);
  }

  @Post('intake')
  @Roles('ADMIN', 'SUPERADMIN')
  @RequireScopes('PRODUCT_CREATE')
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Alta de refacción en un paso: producto, proveedor, compatibilidad y existencia inicial (Admin o PRODUCT_CREATE)',
  })
  intake(@Body() dto: ProductIntakeDto, @Req() req: any) {
    return this.service.intake(dto, { id: req.user.id, type: req.user.type });
  }

  @Get()
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Listar productos' })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'compatibleWith', required: false, type: String, description: 'Filtrar por ID de modelo de moto' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  async findAll(
    @Query('q') q?: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
    @Query('compatibleWith') compatibleWith?: string,
    @Query('year') year?: string,
  ) {
    // Si se filtra por compatibilidad, usamos la lÃ³gica especial
    if (compatibleWith) {
      return this.service.findCompatibleProducts(compatibleWith, year ? Number(year) : undefined);
    }
    
    return this.service.findAll({
      q, categoryId, status,
      page: 1, limit: 100 // Por simplicidad en el filtro, se puede paginar luego
    });
  }

  @Get('by-code/:value')
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Buscar producto por cÃ³digo' })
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
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Obtener existencias de un producto' })
  getStock(@Param('id') id: string) {
    return this.movementsService.getProductStock(id);
  }

  @Put(':id/compatibility')
  @Roles('ADMIN', 'SUPERADMIN')
  @RequireScopes('PRODUCT_CREATE')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Asignar modelos compatibles (Admin o PRODUCT_CREATE)' })
  setCompatibility(@Param('id') id: string, @Body() dto: SetCompatibilityDto) {
    return this.service.setCompatibility(id, dto.modelIds);
  }
}