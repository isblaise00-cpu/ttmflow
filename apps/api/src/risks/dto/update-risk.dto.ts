import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateRiskDto } from './create-risk.dto';

export class UpdateRiskDto extends PartialType(CreateRiskDto) {
  @ApiPropertyOptional({ enum: ['OPEN', 'MITIGATED', 'CLOSED', 'ACCEPTED'] })
  @IsOptional()
  @IsEnum(['OPEN', 'MITIGATED', 'CLOSED', 'ACCEPTED'])
  status?: 'OPEN' | 'MITIGATED' | 'CLOSED' | 'ACCEPTED';
}
