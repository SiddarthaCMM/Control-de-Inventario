import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsOptional, IsIn, ValidateNested, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

class SyncItemDto {
  @ApiProperty()
  @IsString()
  clientId!: string;

  @ApiProperty({ enum: ['SCAN', 'MOVEMENT'] })
  @IsIn(['SCAN', 'MOVEMENT'])
  kind!: string;

  @ApiProperty()
  @IsDateString()
  occurredAt!: string;

  @ApiProperty({ type: Object })
  payload: any;
}

export class SyncBatchDto {
  @ApiProperty({ type: [SyncItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncItemDto)
  items!: SyncItemDto[];
}