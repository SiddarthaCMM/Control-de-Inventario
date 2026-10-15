import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsIn, IsOptional, IsArray, IsDateString } from 'class-validator';

export class ApproveDeviceDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsIn(['APPROVE', 'REJECT'])
  decision!: string;

  @ApiProperty({ type: [String], description: 'Alcances permitidos' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  responsibleName?: string;

  @ApiProperty({ required: false, default: 30 })
  @IsOptional()
  @IsString() // Lo dejamos como string para el DTO, lo convertimos luego
  credentialDays?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}