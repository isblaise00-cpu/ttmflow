import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import {
  getProjectMilestones,
  calculateProgress,
  TRACK_START_MILESTONE,
  type ModelType,
  type TrackType,
} from '@ttmflow/shared';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(dto: CreateProjectDto, userId: string) {
    // Récupérer les jalons requis selon modèle + track (matrice de gouvernance)
    const milestones = getProjectMilestones(
      dto.model as ModelType,
      dto.trackOption as TrackType,
    );

    const startMilestone = TRACK_START_MILESTONE[dto.trackOption as TrackType];

    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        model: dto.model,
        trackOption: dto.trackOption,
        currentMilestone: startMilestone,
        status: 'DRAFT',
        priority: dto.priority || 'MEDIUM',
        estimatedEndDate: dto.estimatedEndDate ? new Date(dto.estimatedEndDate) : null,
        ownerId: userId,
        // Créer les jalons automatiquement selon la matrice
        milestones: {
          create: milestones.map((m) => ({
            code: m.code,
            committeeType: m.committee,
            order: m.order,
            isRequired: true,
            status: m.code === startMilestone ? 'AWAITING_DOCUMENTATION' : 'DRAFT',
          })),
        },
      },
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, fullName: true, department: true, avatarUrl: true },
        },
        milestones: { orderBy: { order: 'asc' } },
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      entityType: 'Project',
      entityId: project.id,
      details: { name: project.name, model: project.model, track: project.trackOption },
    });

    return project;
  }

  async findAll(userId: string, userRole: string, filters?: {
    status?: string;
    model?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    // Les owners ne voient que leurs projets ; les membres de comité et admins voient tout
    const where: Record<string, unknown> = {};
    if (userRole === 'OWNER') {
      where.ownerId = userId;
    }
    if (filters?.status) where.status = filters.status;
    if (filters?.model) where.model = filters.model;

    const [data, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        include: {
          owner: {
            select: { id: true, firstName: true, lastName: true, fullName: true, department: true, avatarUrl: true },
          },
          milestones: { orderBy: { order: 'asc' } },
          _count: { select: { deliverables: true, risks: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.project.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, userId: string, userRole: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, fullName: true, department: true, avatarUrl: true, email: true },
        },
        milestones: {
          orderBy: { order: 'asc' },
          include: {
            votes: {
              include: {
                user: { select: { id: true, firstName: true, lastName: true, fullName: true, avatarUrl: true } },
              },
            },
          },
        },
        deliverables: { orderBy: { createdAt: 'asc' } },
        risks: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!project) throw new NotFoundException('Projet non trouvé');

    // Vérification d'accès
    if (userRole === 'OWNER' && project.ownerId !== userId) {
      throw new ForbiddenException('Accès refusé');
    }

    return project;
  }

  async update(id: string, dto: UpdateProjectDto, userId: string, userRole: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Projet non trouvé');

    if (userRole === 'OWNER' && project.ownerId !== userId) {
      throw new ForbiddenException('Accès refusé');
    }

    // On ne peut modifier un projet qu'en statut DRAFT ou INPUTS_REQUESTED
    if (!['DRAFT', 'INPUTS_REQUESTED'].includes(project.status)) {
      throw new BadRequestException('Impossible de modifier un projet soumis au comité');
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description && { description: dto.description }),
        ...(dto.priority && { priority: dto.priority }),
        ...(dto.estimatedEndDate !== undefined && {
          estimatedEndDate: dto.estimatedEndDate ? new Date(dto.estimatedEndDate) : null,
        }),
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      entityType: 'Project',
      entityId: id,
      details: dto as Record<string, unknown>,
    });

    return updated;
  }

  async submitToCommittee(id: string, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { milestones: { orderBy: { order: 'asc' } } },
    });

    if (!project) throw new NotFoundException('Projet non trouvé');
    if (project.ownerId !== userId) throw new ForbiddenException('Accès refusé');
    if (!['DRAFT', 'AWAITING_DOCUMENTATION', 'INPUTS_REQUESTED'].includes(project.status)) {
      throw new BadRequestException('Ce projet ne peut pas être soumis dans son état actuel');
    }

    const currentMilestone = project.milestones.find(
      (m) => m.code === project.currentMilestone,
    );
    if (!currentMilestone) throw new BadRequestException('Jalon courant introuvable');

    // Mettre à jour le statut
    await this.prisma.$transaction([
      this.prisma.project.update({
        where: { id },
        data: { status: 'SUBMITTED_TO_COMMITTEE' },
      }),
      this.prisma.milestone.update({
        where: { id: currentMilestone.id },
        data: { status: 'SUBMITTED_TO_COMMITTEE', startedAt: new Date() },
      }),
    ]);

    await this.auditService.log({
      userId,
      action: 'SUBMIT_TO_COMMITTEE',
      entityType: 'Project',
      entityId: id,
      details: { milestone: project.currentMilestone },
    });

    return { message: 'Projet soumis au comité avec succès' };
  }

  async archive(id: string, userId: string, userRole: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Projet non trouvé');

    if (userRole === 'OWNER' && project.ownerId !== userId) {
      throw new ForbiddenException('Accès refusé');
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    await this.auditService.log({
      userId,
      action: 'ARCHIVE',
      entityType: 'Project',
      entityId: id,
    });

    return updated;
  }

  async recalculateProgress(projectId: string): Promise<void> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { milestones: { orderBy: { order: 'asc' } } },
    });
    if (!project) return;

    const isCurrentValidated =
      project.milestones.find((m) => m.code === project.currentMilestone)?.decision === 'GO';

    const progress = calculateProgress(
      project.trackOption as TrackType,
      project.currentMilestone as any,
      isCurrentValidated ?? false,
    );

    await this.prisma.project.update({
      where: { id: projectId },
      data: { progress },
    });
  }

  async updateMilestoneQuorum(milestoneId: string, quorumPercent: number, userId: string) {
    const milestone = await this.prisma.milestone.findUnique({ where: { id: milestoneId } });
    if (!milestone) throw new NotFoundException('Jalon non trouvé');
    if (quorumPercent < 1 || quorumPercent > 100) {
      throw new BadRequestException('Le quorum doit être entre 1 et 100%');
    }
    const updated = await this.prisma.milestone.update({
      where: { id: milestoneId },
      data: { quorumPercent },
    });
    await this.auditService.log({
      userId,
      action: 'UPDATE_MILESTONE_QUORUM',
      entityType: 'Milestone',
      entityId: milestoneId,
      details: { quorumPercent } as Record<string, unknown>,
    });
    return updated;
  }
}
