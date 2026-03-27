import { IsString, IsNotEmpty, IsEnum, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({ example: 'Lancement Application Mobile v2' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Refonte complète de l\'application mobile avec nouvelles fonctionnalités...' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: ['PRODUCT', 'INFRASTRUCTURE', 'OTHERS'] })
  @IsEnum(['PRODUCT', 'INFRASTRUCTURE', 'OTHERS'])
  model: 'PRODUCT' | 'INFRASTRUCTURE' | 'OTHERS';

  @ApiProperty({ enum: ['FULL_TRACK', 'FAST_TRACK', 'SUPER_FAST_TRACK'] })
  @IsEnum(['FULL_TRACK', 'FAST_TRACK', 'SUPER_FAST_TRACK'])
  trackOption: 'FULL_TRACK' | 'FAST_TRACK' | 'SUPER_FAST_TRACK';

  @ApiPropertyOptional({ enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsOptional()
  @IsDateString()
  estimatedEndDate?: string;
}
