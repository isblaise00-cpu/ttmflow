import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { VotesService } from './votes.service';
import { CastVoteDto } from './dto/cast-vote.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Votes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('milestones/:milestoneId/votes')
export class VotesController {
  constructor(private votesService: VotesService) {}

  @Post()
  @Roles('COMMITTEE_MEMBER', 'ADMIN')
  @ApiOperation({ summary: 'Voter GO / NO GO / INPUTS' })
  castVote(
    @Param('milestoneId') milestoneId: string,
    @Body() dto: CastVoteDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.votesService.castVote(milestoneId, dto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Voir les votes d\'un jalon' })
  getVotes(@Param('milestoneId') milestoneId: string) {
    return this.votesService.getVotes(milestoneId);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Résumé des votes (quorum, majorité)' })
  getSummary(@Param('milestoneId') milestoneId: string) {
    return this.votesService.getVoteSummary(milestoneId);
  }
}
