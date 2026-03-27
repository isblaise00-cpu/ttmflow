import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CastVoteDto {
  @ApiProperty({ enum: ['GO', 'NOGO', 'INPUTS'] })
  @IsEnum(['GO', 'NOGO', 'INPUTS'])
  decision: 'GO' | 'NOGO' | 'INPUTS';

  @ApiPropertyOptional({ example: 'Le dossier est complet, projet validé.' })
  @IsOptional()
  @IsString()
  comment?: string;
}
