import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, IsDateString, Min } from 'class-validator';

export class SaleVehicleDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  soldAt?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiProperty({ required: false })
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