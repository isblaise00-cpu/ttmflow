import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CommitteeType } from '@prisma/client';

/** Compute a virtual status from startedAt / endedAt */
function computeStatus(
  startedAt: Date | null,
  endedAt: Date | null,
): 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' {
  if (endedAt) return 'COMPLETED';
  if (startedAt) return 'IN_PROGRESS';
  return 'SCHEDULED';
}

@Injectable()
export class SessionsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateSessionDto, userId: string) {
    // Validate milestone if provided
    if (dto.milestoneId) {
      const milestone = await this.prisma.milestone.findUnique({
        where: { id: dto.milestoneId },
        include: { project: true },
      });
      if (!milestone) throw new NotFoundException('Jalon non trouvé');

      const dateStr = new Date(dto.scheduledAt).toLocaleString('fr-FR', {
        day: '2-digit', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
      const body = `Session TTM planifiée pour le projet "${milestone.project.name}" — Jalon ${milestone.code} le ${dateStr}`;

      // Notifier les membres du comité concerné
      await this.notificationsService.notifyCommittee(
        milestone.committeeType as CommitteeType,
        'SESSION_SCHEDULED',
        'Session TTM Live planifiée',
        body,
      );

      // Notifier le porteur du projet
      await this.notificationsService.notifyUser(
        milestone.project.ownerId,
        'SESSION_SCHEDULED',
        'Session TTM Live planifiée pour votre projet',
        body,
      );
    }

    const session = await this.prisma.session.create({
      data: {
        title: dto.title,
        scheduledAt: new Date(dto.scheduledAt),
        durationMin: dto.durationMinutes ?? 60,
        meetingUrl: dto.meetingUrl,
        inviteLink: randomUUID(),
        ...(dto.projectId ? { projectId: dto.projectId } : {}),
        ...(dto.milestoneId ? { milestoneId: dto.milestoneId } : {}),
      },
      include: {
        project: { select: { id: true, name: true } },
        milestone: { select: { id: true, code: true, committeeType: true } },
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE_SESSION',
      entityType: 'Session',
      entityId: session.id,
      details: { projectId: dto.projectId, milestoneId: dto.milestoneId } as Record<string, unknown>,
    });

    return this.formatSession(session);
  }

  async findAll(filters?: { projectId?: string }) {
    const sessions = await this.prisma.session.findMany({
      where: {
        ...(filters?.projectId ? { projectId: filters.projectId } : {}),
      },
      orderBy: { scheduledAt: 'desc' },
      include: {
        project: { select: { id: true, name: true } },
        milestone: { select: { id: true, code: true, committeeType: true } },
        _count: { select: { participants: true } },
      },
    });
    return sessions.map((s) => this.formatSession(s));
  }

  async findOne(id: string) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        project: { select: { id: true, name: true, model: true, trackOption: true, owner: { select: { id: true, fullName: true } } } },
        milestone: { select: { id: true, code: true, committeeType: true, decision: true } },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                fullName: true,
                avatarUrl: true,
              },
            },
          },
        },
        chatMessages: { orderBy: { sentAt: 'asc' } },
      },
    });
    if (!session) throw new NotFoundException('Session non trouvée');
    return this.formatSession(session);
  }

  async start(id: string, userId: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Session non trouvée');
    if (session.startedAt) throw new BadRequestException('Session déjà démarrée');

    const updated = await this.prisma.session.update({
      where: { id },
      data: { startedAt: new Date() },
    });

    if (session.milestoneId) {
      await this.prisma.milestone.update({
        where: { id: session.milestoneId },
        data: { status: 'IN_SESSION' },
      });
    }


    await this.auditService.log({
      userId,
      action: 'START_SESSION',
      entityType: 'Session',
      entityId: id,
    });

    return this.formatSession(updated);
  }

  async end(id: string, userId: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Session non trouvée');

    const pv = await this.generatePv(id);

    const updated = await this.prisma.session.update({
      where: { id },
      data: { endedAt: new Date(), pvGenerated: true, pvContent: pv },
    });

    await this.auditService.log({
      userId,
      action: 'END_SESSION',
      entityType: 'Session',
      entityId: id,
    });

    return this.formatSession(updated);
  }

  async join(id: string, userId: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Session non trouvée');

    return this.prisma.sessionParticipant.upsert({
      where: { sessionId_userId: { sessionId: id, userId } },
      update: { joinedAt: new Date() },
      create: { sessionId: id, userId, joinedAt: new Date() },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async generatePv(id: string): Promise<string> {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        project: { select: { name: true } },
        milestone: {
          include: {
            votes: { include: { user: { select: { fullName: true } } } },
          },
        },
        participants: { include: { user: { select: { fullName: true } } } },
      },
    });
    if (!session) throw new NotFoundException('Session non trouvée');

    const dateStr = session.scheduledAt.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const participantNames = session.participants.map((p) => p.user.fullName).join(', ');

    const votesSummary = session.milestone?.votes
      .map(
        (v) =>
          `  - ${v.user.fullName} : ${v.decision}${v.comment ? ` (${v.comment})` : ''}`,
      )
      .join('\n') ?? '';

    const goCount = session.milestone?.votes.filter((v) => v.decision === 'GO').length ?? 0;
    const nogoCount = session.milestone?.votes.filter((v) => v.decision === 'NOGO').length ?? 0;
    const inputsCount =
      session.milestone?.votes.filter((v) => v.decision === 'INPUTS').length ?? 0;

    return `PROCÈS-VERBAL DE SESSION DE COMITÉ
====================================
Date : ${dateStr}
Projet : ${session.project?.name ?? 'Non spécifié'}
Jalon : ${session.milestone?.code ?? 'Non spécifié'}
${session.title ? `Titre : ${session.title}` : ''}

PARTICIPANTS
------------
${participantNames || 'Aucun participant enregistré'}

VOTES
-----
${votesSummary || 'Aucun vote enregistré'}

Résumé : GO: ${goCount} | NOGO: ${nogoCount} | INPUTS: ${inputsCount}
Décision finale : ${session.milestone?.decision ?? 'En attente'}

Généré par TTMFlow le ${new Date().toLocaleString('fr-FR')}`.trim();
  }

  async sendChat(id: string, content: string, senderId: string, senderName: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Session non trouvée');
    return this.prisma.sessionChatMessage.create({
      data: { sessionId: id, content, senderId, senderName },
    });
  }

  /** Shape raw Prisma session into API response with computed status */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private formatSession(session: any) {
    return {
      ...session,
      status: computeStatus(session.startedAt, session.endedAt),
      durationMinutes: session.durationMin,
      projectName: session.project?.name,
      milestoneName: session.milestone?.code,
    };
  }
}
