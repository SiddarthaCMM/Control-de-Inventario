import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsInt, IsOptional, IsDateString, IsUUID, Min, ValidateNested } from 'class-validator';
import { CustomerDto } from './customer.dto';

/**
 * Venta de una motocicleta. El dueño se indica con UNA de estas opciones:
 * - customerId: un cliente que ya existe.
 * - customer: los datos de un cliente nuevo.
 * - customerName/customerPhone: forma anterior (se conserva por compatibilidad; crea un cliente).
 * Sin ninguna, la venta se registra sin dueño (comportamiento anterior).
 */
export class SaleVehicleDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  soldAt?: string;

  @ApiProperty({ required: false, description: 'Cliente existente' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ required: false, type: CustomerDto, description: 'Cliente nuevo' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer?: CustomerDto;

  @ApiProperty({ required: false, deprecated: true })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiProperty({ required: false, deprecated: true })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  warrantyMonths!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  coverage?: string;
}
