import { Controller, Get, Post, Body, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequireScopes } from '../auth/scopes.decorator';

@ApiTags('Categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get()
  @RequireScopes('PRODUCT_READ')
  @ApiOperation({ summary: 'Listar categorías' })
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Crear categoría (Admin)' })
  create(@Body() data: { name: string; parentId?: string }) {
    return this.service.create(data);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SUPERADMIN')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Editar categoría (Admin)' })
  update(@Param('id') id: string, @Body() data: { name?: string; parentId?: string }) {
    return this.service.update(id, data);
  }
}