import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** Datos del dueño de una motocicleta (contrato v2.0). Dato sensible: solo con CUSTOMER_DATA_READ o ADMIN. */
export class CustomerDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ required: false, example: '5512345678' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9+()\s-]{7,20}$/, { message: 'El teléfono solo admite dígitos, espacios y + ( ) -, de 7 a 20 caracteres' })
  phone?: string;

  @ApiProperty({ required: false, example: 'juan@correo.com' })
  @IsOptional()
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(160)
  email?: string;

  @ApiProperty({ required: false, example: 'Av. Juárez 120, Col. Centro' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  address?: string;

  @ApiProperty({ required: false, example: 'Guadalajara' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiProperty({ required: false, example: 'Jalisco' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @ApiProperty({ required: false, example: '44100' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9A-Za-z -]{3,10}$/, { message: 'El código postal no es válido' })
  postalCode?: string;
}
