import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, IsIn, Min } from 'class-validator';

export class CreateMovementDto {
  @ApiProperty()
  @IsString()
  productId!: string;

  @ApiProperty({ enum: ['ENTRY', 'EXIT'] })
  @IsIn(['ENTRY', 'EXIT'])
  type!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({ required: false, default: 'Ubicación Principal' })
  @IsOptional()
  @IsString()
  locationId?: string;
}