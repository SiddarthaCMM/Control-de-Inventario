import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@prueba.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '12345' })
  @IsString()
  @MinLength(4)
  password!: string;
}