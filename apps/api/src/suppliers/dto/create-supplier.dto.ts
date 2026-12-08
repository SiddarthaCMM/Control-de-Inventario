import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateSupplierDto {
  @ApiProperty({ example: 'Refacciones del Bajío' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9+()\s-]{7,20}$/, { message: 'El teléfono solo admite dígitos, espacios y + ( ) -, de 7 a 20 caracteres' })
  phone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(160)
  email?: string;
}

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {
  @ApiProperty({ required: false, enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: string;
}
