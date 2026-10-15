import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Min } from 'class-validator';

export class CreateVehicleModelDto {
  @ApiProperty()
  @IsString()
  brand!: string;

  @ApiProperty()
  @IsString()
  model!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(1990)
  yearFrom?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(1990)
  yearTo?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  engineCc?: number;
}