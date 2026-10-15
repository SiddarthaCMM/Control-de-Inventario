import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Min } from 'class-validator';

export class AdjustStockDto {
  @ApiProperty()
  @IsString()
  productId!: string;

  @ApiProperty({ required: false, description: 'Si no se envía, usa la ubicación MAIN' })
  @IsOptional()
  @IsString()
  locationId?: string;

  @ApiProperty({ required: false, description: 'Cantidad a sumar/restar (ej. -2 o 5)' })
  @IsOptional()
  @IsInt()
  delta?: number;

  @ApiProperty({ required: false, description: 'Si se envía, fija el stock exacto a esta cantidad' })
  @IsOptional()
  @IsInt()
  @Min(0)
  newQuantity?: number;

  @ApiProperty()
  @IsString()
  reason!: string;
}