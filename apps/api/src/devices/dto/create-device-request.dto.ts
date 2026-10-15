import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateDeviceRequestDto {
  @ApiProperty()
  @IsString()
  @MinLength(36) // UUID v4
  installationId!: string;

  @ApiProperty()
  @IsString()
  deviceName!: string;

  @ApiProperty()
  @IsString()
  responsibleName!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}