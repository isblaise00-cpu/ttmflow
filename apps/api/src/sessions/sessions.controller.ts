import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sessions')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les sessions' })
  @ApiQuery({ name: 'projectId', required: false })
  @ApiQuery({ name: 'status', required: false })
  findAll(
    @Query('projectId') projectId?: string,
    @Query('status') status?: string,
  ) {
    return this.sessionsService.findAll({ projectId });
  }

  @Post()
  @ApiOperation({ summary: 'Créer une session de comité' })
  create(
    @Body() dto: CreateSessionDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.sessionsService.create(dto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'une session' })
  findOne(@Param('id') id: string) {
    return this.sessionsService.findOne(id);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Démarrer une session' })
  start(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.sessionsService.start(id, user.id);
  }

  @Post(':id/end')
  @ApiOperation({ summary: 'Terminer une session et générer le PV' })
  end(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.sessionsService.end(id, user.id);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Rejoindre une session' })
  join(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.sessionsService.join(id, user.id);
  }

  @Get(':id/pv')
  @ApiOperation({ summary: 'Générer / récupérer le PV d\'une session' })
  generatePv(@Param('id') id: string) {
    return this.sessionsService.generatePv(id);
  }

  @Post(':id/chat')
  @ApiOperation({ summary: 'Envoyer un message de chat' })
  sendChat(
    @Param('id') id: string,
    @Body() body: { content: string },
    @CurrentUser() user: { id: string; fullName: string },
  ) {
    return this.sessionsService.sendChat(id, body.content, user.id, user.fullName);
  }
}
