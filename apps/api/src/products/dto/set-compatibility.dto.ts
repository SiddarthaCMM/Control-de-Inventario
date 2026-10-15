import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class SetCompatibilityDto {
  @ApiProperty({ type: [String], description: 'Arreglo de IDs de modelos de moto' })
  @IsArray()
  @IsString({ each: true })
  modelIds!: string[];
}