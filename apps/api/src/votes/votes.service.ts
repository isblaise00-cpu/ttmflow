import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { ProjectsService } from '../projects/projects.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CastVoteDto } from './dto/cast-vote.dto';
import { getNextMilestone, type TrackType, type MilestoneType } from '@ttmflow/shared';

@Injectable()
export class VotesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private projectsService: ProjectsService,
    @Inject(forwardRef(() => NotificationsService))
    private notificationsService: NotificationsService,
  ) {}

  async castVote(milestoneId: string, dto: CastVoteDto, userId: string) {
    const milestone = await this.prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        project: true,
        votes: true,
      },
    });

    if (!milestone) throw new NotFoundException('Jalon non trouvé');

    // Vérifier que le jalon est soumis au comité
    if (milestone.status !== 'SUBMITTED_TO_COMMITTEE' && milestone.status !== 'IN_SESSION') {
      throw new BadRequestException('Ce jalon n\'est pas en attente de vote');
    }

    // Vérifier que l'utilisateur est membre du comité responsable
    const membership = await this.prisma.committeeMember.findFirst({
      where: {
        userId,
        committee: { type: milestone.committeeType },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        `Vous n'êtes pas membre du comité ${milestone.committeeType}`,
      );
    }

    // Un seul vote par membre par jalon (upsert)
    const existingVote = await this.prisma.vote.findUnique({
      where: { milestoneId_userId: { milestoneId, userId } },
    });

    let vote;
    if (existingVote) {
      // Modifier le vote existant
      vote = await this.prisma.vote.update({
        where: { id: existingVote.id },
        data: { decision: dto.decision, comment: dto.comment, votedAt: new Date() },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, fullName: true, avatarUrl: true } },
        },
      });
    } else {
      // Nouveau vote
      vote = await this.prisma.vote.create({
        data: {
          decision: dto.decision,
          comment: dto.comment,
          milestoneId,
          userId,
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, fullName: true, avatarUrl: true } },
        },
      });
    }

    await this.auditService.log({
      userId,
      action: 'VOTE',
      entityType: 'Milestone',
      entityId: milestoneId,
      details: { decision: dto.decision, projectId: milestone.projectId },
    });

    // Vérifier si le quorum est atteint et calculer la décision
    await this.checkAndApplyDecision(milestoneId);

    return vote;
  }

  async getVotes(milestoneId: string) {
    const votes = await this.prisma.vote.findMany({
      where: { milestoneId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, fullName: true, avatarUrl: true } },
      },
      orderBy: { votedAt: 'asc' },
    });
    return votes;
  }

  async getVoteSummary(milestoneId: string) {
    const milestone = await this.prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        votes: true,
        project: true,
      },
    });
    if (!milestone) throw new NotFoundException('Jalon non trouvé');

    // Récupérer le nombre total de membres du comité
    const committee = await this.prisma.committee.findUnique({
      where: { type: milestone.committeeType },
      include: { members: true },
    });

    const totalMembers = committee?.members.length || 0;
    const quorumPercent = committee?.quorumPercent || 60;
    const quorumNeeded = Math.ceil((totalMembers * quorumPercent) / 100);

    const goCount = milestone.votes.filter((v) => v.decision === 'GO').length;
    const nogoCount = milestone.votes.filter((v) => v.decision === 'NOGO').length;
    const inputsCount = milestone.votes.filter((v) => v.decision === 'INPUTS').length;
    const totalVotes = milestone.votes.length;
    const quorumReached = totalVotes >= quorumNeeded;

    // Décision majoritaire simple
    let currentDecision: 'GO' | 'NOGO' | 'INPUTS' | undefined;
    if (quorumReached) {
      if (goCount > nogoCount && goCount > inputsCount) {
        currentDecision = 'GO';
      } else if (nogoCount >= goCount && nogoCount > inputsCount) {
        currentDecision = 'NOGO';
      } else if (inputsCount > 0) {
        currentDecision = 'INPUTS';
      }
    }

    return {
      total: totalVotes,
      go: goCount,
      nogo: nogoCount,
      inputs: inputsCount,
      totalMembers,
      quorumNeeded,
      quorumReached,
      currentDecision,
    };
  }

  /**
   * Vérifie si le quorum est atteint et applique la décision finale
   */
  private async checkAndApplyDecision(milestoneId: string): Promise<void> {
    const summary = await this.getVoteSummary(milestoneId);

    if (!summary.quorumReached || !summary.currentDecision) return;

    const milestone = await this.prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: { project: { include: { milestones: { orderBy: { order: 'asc' } } } } },
    });
    if (!milestone) return;

    const decision = summary.currentDecision;

    if (decision === 'GO') {
      await this.applyGoDecision(milestone, milestoneId);
    } else if (decision === 'NOGO') {
      await this.applyNogoDecision(milestone.project, milestoneId);
    } else if (decision === 'INPUTS') {
      await this.applyInputsDecision(milestone.project, milestoneId);
    }
  }

  private async applyGoDecision(
    milestone: {
      id: string;
      code: string;
      project: {
        id: string;
        trackOption: string;
        ownerId: string;
        milestones: Array<{ id: string; code: string; order: number }>;
      };
    },
    milestoneId: string,
  ) {
    // Calculer le prochain jalon
    const nextMilestone = getNextMilestone(
      milestone.project.trackOption as TrackType,
      milestone.code as MilestoneType,
    );

    if (nextMilestone) {
      // Avancer au prochain jalon
      const nextMilestoneRecord = milestone.project.milestones.find(
        (m) => m.code === nextMilestone,
      );

      await this.prisma.$transaction([
        // Marquer le jalon actuel comme validé
        this.prisma.milestone.update({
          where: { id: milestoneId },
          data: { status: 'VALIDATED', decision: 'GO', completedAt: new Date() },
        }),
        // Avancer le projet
        this.prisma.project.update({
          where: { id: milestone.project.id },
          data: {
            status: 'AWAITING_DOCUMENTATION',
            currentMilestone: nextMilestone,
          },
        }),
        // Activer le prochain jalon
        ...(nextMilestoneRecord
          ? [
              this.prisma.milestone.update({
                where: { id: nextMilestoneRecord.id },
                data: { status: 'AWAITING_DOCUMENTATION', startedAt: new Date() },
              }),
            ]
          : []),
      ]);

      // Notifier le owner du projet
      await this.notificationsService.notifyUser(
        milestone.project.ownerId,
        'DECISION_MADE',
        'Jalon validé !',
        `Votre jalon ${milestone.code} a été validé (GO). Prochain jalon : ${nextMilestone}`,
      );
    } else {
      // T4 validé = projet terminé (Go-To-Market)
      await this.prisma.$transaction([
        this.prisma.milestone.update({
          where: { id: milestoneId },
          data: { status: 'VALIDATED', decision: 'GO', completedAt: new Date() },
        }),
        this.prisma.project.update({
          where: { id: milestone.project.id },
          data: {
            status: 'VALIDATED',
            actualEndDate: new Date(),
            progress: 100,
          },
        }),
      ]);

      // Notifier le owner : projet entièrement validé
      await this.notificationsService.notifyUser(
        milestone.project.ownerId,
        'DECISION_MADE',
        'Projet validé — Go-To-Market !',
        `Votre projet a été entièrement validé. Félicitations !`,
      );
    }

    // Recalculer la progression
    await this.projectsService.recalculateProgress(milestone.project.id);
  }

  private async applyNogoDecision(
    project: { id: string; ownerId: string },
    milestoneId: string,
  ) {
    await this.prisma.$transaction([
      this.prisma.milestone.update({
        where: { id: milestoneId },
        data: { status: 'REJECTED', decision: 'NOGO' },
      }),
      this.prisma.project.update({
        where: { id: project.id },
        data: { status: 'REJECTED' },
      }),
    ]);

    // Notifier le owner du projet
    await this.notificationsService.notifyUser(
      project.ownerId,
      'DECISION_MADE',
      'Jalon rejeté — corrections nécessaires',
      'Votre jalon a reçu une décision NOGO. Des corrections sont nécessaires avant de soumettre à nouveau.',
    );
  }

  private async applyInputsDecision(
    project: { id: string; ownerId: string },
    milestoneId: string,
  ) {
    await this.prisma.$transaction([
      this.prisma.milestone.update({
        where: { id: milestoneId },
        data: { status: 'INPUTS_REQUESTED', decision: 'INPUTS' },
      }),
      this.prisma.project.update({
        where: { id: project.id },
        data: { status: 'INPUTS_REQUESTED' },
      }),
    ]);

    // Notifier le owner du projet
    await this.notificationsService.notifyUser(
      project.ownerId,
      'INPUTS_REQUESTED',
      'Inputs demandés par le comité',
      'Le comité a demandé des informations complémentaires sur votre jalon.',
    );
  }
}
