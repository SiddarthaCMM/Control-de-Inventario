import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class ScanDto {
  @ApiProperty({ example: '3MZRF00A9N0000001' })
  @IsString()
  rawValue!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  format?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  clientScanId?: string;
}