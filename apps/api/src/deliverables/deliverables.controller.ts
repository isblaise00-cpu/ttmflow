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
import { DeliverablesService } from './deliverables.service';
import { CreateDeliverableDto } from './dto/create-deliverable.dto';
import { UpdateDeliverableDto } from './dto/update-deliverable.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Deliverables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects/:projectId/deliverables')
export class DeliverablesController {
  constructor(private deliverablesService: DeliverablesService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les livrables d\'un projet' })
  findAll(@Param('projectId') projectId: string) {
    return this.deliverablesService.findAll(projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Créer un livrable' })
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateDeliverableDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.create(projectId, dto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un livrable' })
  findOne(@Param('id') id: string) {
    return this.deliverablesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Modifier un livrable (crée une version automatiquement)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDeliverableDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.update(id, dto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un livrable' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.remove(id, user.id);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Soumettre un livrable au comité' })
  submit(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.submit(id, user.id);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Historique des versions d\'un livrable' })
  getVersions(@Param('id') id: string) {
    return this.deliverablesService.getVersions(id);
  }
}
