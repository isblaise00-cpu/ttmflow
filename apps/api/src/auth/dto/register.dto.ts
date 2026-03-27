import { IsEmail, IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'jean.dupont@entreprise.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'MotDePasse123!' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Jean' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Dupont' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'Direction Digitale' })
  @IsString()
  @IsNotEmpty()
  department: string;

  @ApiPropertyOptional({ example: 'Chef de projet' })
  @IsOptional()
  @IsString()
  function?: string;

  @ApiPropertyOptional({ example: 'Marie Martin' })
  @IsOptional()
  @IsString()
  n1Name?: string;

  @ApiPropertyOptional({ example: 'marie.martin@entreprise.com' })
  @IsOptional()
  @IsEmail()
  n1Email?: string;
}
