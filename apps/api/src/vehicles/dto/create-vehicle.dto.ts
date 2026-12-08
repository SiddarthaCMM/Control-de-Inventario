import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Matches, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SaleVehicleDto } from './sale-vehicle.dto';

export class CreateVehicleDto {
  @ApiProperty({ example: '3MZRF00A9N0000001', description: '17 caracteres alfanuméricos, sin I, O ni Q' })
  @IsString()
  @Matches(/^[A-HJ-NPR-Z0-9]{17}$/, { message: 'El VIN debe tener 17 caracteres alfanuméricos y no puede contener I, O ni Q' })
  vin!: string;

  @ApiProperty()
  @IsString()
  brand!: string;

  @ApiProperty()
  @IsString()
  model!: string;

  @ApiProperty({ example: 2024 })
  @IsInt()
  @Min(1990)
  @Max(new Date().getFullYear() + 1)
  year!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiProperty({
    required: false,
    type: SaleVehicleDto,
    description: 'Si viene, la moto se registra ya vendida y con su dueño, en la misma transacción',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SaleVehicleDto)
  sale?: SaleVehicleDto;
}
