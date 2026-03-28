import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { MilestoneCode } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateRiskDto } from './dto/create-risk.dto';
import { UpdateRiskDto } from './dto/update-risk.dto';

@Injectable()
export class RisksService {
  private readonly logger = new Logger(RisksService.name);

  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(projectId: string, dto: CreateRiskDto, userId: string) {
    const risk = await this.prisma.risk.create({
      data: {
        description: dto.description,
        probability: dto.probability,
        impact: dto.impact,
        mitigation: dto.mitigation,
        milestoneCode: dto.milestoneCode as MilestoneCode | undefined,
        projectId,
        status: 'OPEN',
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE_RISK',
      entityType: 'Risk',
      entityId: risk.id,
      details: { projectId, probability: dto.probability, impact: dto.impact },
    });

    this.logger.log(`Risque ${risk.id} créé par ${userId} sur projet ${projectId}`);
    return risk;
  }

  async findAll(projectId: string) {
    return this.prisma.risk.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, dto: UpdateRiskDto, userId: string) {
    const existing = await this.prisma.risk.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Risque non trouvé');

    const updated = await this.prisma.risk.update({
      where: { id },
      data: {
        description: dto.description,
        probability: dto.probability,
        impact: dto.impact,
        mitigation: dto.mitigation,
        milestoneCode: dto.milestoneCode as MilestoneCode | undefined,
        status: dto.status,
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE_RISK',
      entityType: 'Risk',
      entityId: id,
      details: { status: dto.status },
    });

    this.logger.log(`Risque ${id} mis à jour par ${userId}`);
    return updated;
  }

  async remove(id: string, userId: string) {
    const existing = await this.prisma.risk.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Risque non trouvé');

    await this.prisma.risk.delete({ where: { id } });

    await this.auditService.log({
      userId,
      action: 'DELETE_RISK',
      entityType: 'Risk',
      entityId: id,
    });

    this.logger.log(`Risque ${id} supprimé par ${userId}`);
    return { deleted: true };
  }
}
