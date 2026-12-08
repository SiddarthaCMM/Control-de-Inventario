import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CodeDto, CreateProductDto } from './create-product.dto';

export class InitialStockDto {
  @ApiProperty({ example: 10, description: 'Existencia inicial; 0 registra la refacción sin stock' })
  @IsInt()
  @Min(0)
  @Max(100000)
  quantity!: number;

  @ApiProperty({ required: false, description: 'Ubicación; por defecto MAIN' })
  @IsOptional()
  @IsUUID()
  locationId?: string;
}

/**
 * Alta de una refacción en un solo paso (contrato v2.0): producto, códigos, proveedor,
 * modelos compatibles y existencia inicial, todo en una transacción.
 */
export class ProductIntakeDto extends OmitType(CreateProductDto, ['codes'] as const) {
  @ApiProperty({ type: [CodeDto], required: false, description: 'Códigos de escaneo; por defecto, el SKU como código principal' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CodeDto)
  codes?: CodeDto[];

  @ApiProperty({ type: [String], required: false, description: 'IDs de modelos de moto compatibles' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  modelIds?: string[];

  @ApiProperty({ type: InitialStockDto, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => InitialStockDto)
  initialStock?: InitialStockDto;

  @ApiProperty({ required: false, description: 'Motivo del movimiento de entrada' })
  @IsOptional()
  @IsString()
  reason?: string;
}
