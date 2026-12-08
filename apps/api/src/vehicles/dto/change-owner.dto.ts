import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { CustomerDto } from './customer.dto';

/** Cambio de dueño (p. ej. venta de segunda mano). Indica customerId o customer, no ambos. */
export class ChangeOwnerDto {
  @ApiProperty({ required: false, description: 'Cliente existente' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ required: false, type: CustomerDto, description: 'Cliente nuevo' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer?: CustomerDto;

  @ApiProperty({ required: false, description: 'Desde cuándo es el dueño; por defecto, ahora' })
  @IsOptional()
  @IsDateString()
  startedAt?: string;
}
