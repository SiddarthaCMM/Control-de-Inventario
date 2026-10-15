import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateClaimDto {
  @ApiProperty({ example: 'El motor hace un ruido extraño.' })
  @IsString()
  @MinLength(10)
  description!: string;
}