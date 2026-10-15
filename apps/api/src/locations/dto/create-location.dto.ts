import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn, MinLength } from 'class-validator';

export class CreateLocationDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ enum: ['ALMACEN', 'ZONA', 'ESTANTE', 'CONTENEDOR', 'SUCURSAL', 'SALA_VENTAS', 'PATIO'] })
  @IsIn(['ALMACEN', 'ZONA', 'ESTANTE', 'CONTENEDOR', 'SUCURSAL', 'SALA_VENTAS', 'PATIO'])
  type!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiProperty({ example: 'ALM-01', description: 'Código único escaneable' })
  @IsString()
  @MinLength(2)
  code!: string;
}