import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  UseGuards, Query, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Projets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Créer un nouveau projet TTM' })
  create(
    @Body() dto: CreateProjectDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.projectsService.create(dto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Lister les projets' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'model', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @CurrentUser() user: { id: string; role: string },
    @Query('status') status?: string,
    @Query('model') model?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit = 20,
  ) {
    return this.projectsService.findAll(user.id, user.role, { status, model, page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un projet' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.projectsService.findOne(id, user.id, user.role);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Modifier un projet' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.projectsService.update(id, dto, user.id, user.role);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Soumettre au comité' })
  submit(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.projectsService.submitToCommittee(id, user.id);
  }

  @Post(':id/archive')
  @ApiOperation({ summary: 'Archiver un projet' })
  archive(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.projectsService.archive(id, user.id, user.role);
  }

  @Patch('milestones/:milestoneId/quorum')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Ajuster le quorum d\'un jalon (admin seulement)' })
  updateMilestoneQuorum(
    @Param('milestoneId') milestoneId: string,
    @Body('quorumPercent') quorumPercent: number,
    @CurrentUser() user: { id: string },
  ) {
    return this.projectsService.updateMilestoneQuorum(milestoneId, quorumPercent, user.id);
  }
}
