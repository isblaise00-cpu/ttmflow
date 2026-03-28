import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RisksService } from './risks.service';
import { CreateRiskDto } from './dto/create-risk.dto';
import { UpdateRiskDto } from './dto/update-risk.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Risks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects/:projectId/risks')
export class RisksController {
  constructor(private risksService: RisksService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les risques d\'un projet' })
  findAll(@Param('projectId') projectId: string) {
    return this.risksService.findAll(projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Créer un risque' })
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateRiskDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.risksService.create(projectId, dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mettre à jour un risque' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRiskDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.risksService.update(id, dto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un risque' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.risksService.remove(id, user.id);
  }
}
