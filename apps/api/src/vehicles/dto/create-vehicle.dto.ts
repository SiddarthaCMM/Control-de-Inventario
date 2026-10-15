import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Matches, Min, Max } from 'class-validator';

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
}