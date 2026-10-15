import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, IsOptional, IsIn } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'nuevo@refaccionaria.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ enum: ['ADMIN', 'OPERATOR'], required: false, default: 'OPERATOR' })
  @IsOptional()
  @IsIn(['ADMIN', 'OPERATOR'])
  role?: string;
}