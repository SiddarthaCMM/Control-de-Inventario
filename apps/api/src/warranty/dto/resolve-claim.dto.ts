import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsIn, IsOptional } from 'class-validator';

export class ResolveClaimDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED', 'RESOLVED'] })
  @IsIn(['APPROVED', 'REJECTED', 'RESOLVED'])
  status!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  resolution?: string;
}