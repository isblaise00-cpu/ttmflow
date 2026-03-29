import { Injectable, NotFoundException } from '@nestjs/common';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDeliverableDto } from './dto/create-deliverable.dto';
import { UpdateDeliverableDto } from './dto/update-deliverable.dto';

@Injectable()
export class DeliverablesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(projectId: string, dto: CreateDeliverableDto, userId: string) {
    const deliverable = await this.prisma.deliverable.create({
      data: {
        title: dto.title,
        contentHtml: dto.contentHtml,
        contentJson: dto.contentJson as object | undefined,
        projectId,
        milestoneId: dto.milestoneId,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE_DELIVERABLE',
      entityType: 'Deliverable',
      entityId: deliverable.id,
      details: { title: dto.title, projectId },
    });

    return deliverable;
  }

  async findAll(projectId: string) {
    return this.prisma.deliverable.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
      include: {
        milestone: { select: { id: true, code: true } },
        files: { orderBy: { uploadedAt: 'desc' } },
        _count: { select: { files: true, comments: true, versions: true } },
      },
    });
  }

  async findOne(id: string) {
    const deliverable = await this.prisma.deliverable.findUnique({
      where: { id },
      include: {
        milestone: { select: { id: true, code: true } },
        files: { orderBy: { uploadedAt: 'desc' } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, fullName: true, avatarUrl: true },
            },
          },
        },
        versions: { orderBy: { version: 'desc' } },
      },
    });

    if (!deliverable) throw new NotFoundException('Livrable non trouvé');
    return deliverable;
  }

  async update(id: string, dto: UpdateDeliverableDto, userId: string) {
    const existing = await this.prisma.deliverable.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Livrable non trouvé');

    // Incrémenter le numéro de version
    const newVersion = existing.version + 1;

    // Sauvegarde de l'état actuel avant modification
    await this.prisma.deliverableVersion.create({
      data: {
        deliverableId: id,
        version: existing.version,
        contentHtml: existing.contentHtml,
        contentJson: existing.contentJson as object | undefined,
      },
    });

    const updated = await this.prisma.deliverable.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.contentHtml !== undefined && { contentHtml: dto.contentHtml }),
        ...(dto.contentJson !== undefined && { contentJson: dto.contentJson as object }),
        ...(dto.milestoneId !== undefined && { milestoneId: dto.milestoneId }),
        version: newVersion,
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE_DELIVERABLE',
      entityType: 'Deliverable',
      entityId: id,
      details: { version: newVersion } as Record<string, unknown>,
    });

    return updated;
  }

  async remove(id: string, userId: string) {
    const deliverable = await this.prisma.deliverable.findUnique({ where: { id } });
    if (!deliverable) throw new NotFoundException('Livrable non trouvé');

    await this.prisma.deliverable.delete({ where: { id } });

    await this.auditService.log({
      userId,
      action: 'DELETE_DELIVERABLE',
      entityType: 'Deliverable',
      entityId: id,
      details: { title: deliverable.title } as Record<string, unknown>,
    });

    return { deleted: true };
  }

  async submit(id: string, userId: string) {
    const deliverable = await this.prisma.deliverable.findUnique({ where: { id } });
    if (!deliverable) throw new NotFoundException('Livrable non trouvé');

    const updated = await this.prisma.deliverable.update({
      where: { id },
      data: { isSubmitted: true },
    });

    await this.auditService.log({
      userId,
      action: 'SUBMIT_DELIVERABLE',
      entityType: 'Deliverable',
      entityId: id,
      details: { title: deliverable.title } as Record<string, unknown>,
    });

    return updated;
  }

  async getVersions(id: string) {
    const deliverable = await this.prisma.deliverable.findUnique({ where: { id } });
    if (!deliverable) throw new NotFoundException('Livrable non trouvé');

    return this.prisma.deliverableVersion.findMany({
      where: { deliverableId: id },
      orderBy: { version: 'desc' },
    });
  }

  async attachFile(id: string, file: Express.Multer.File, userId: string) {
    const deliverable = await this.prisma.deliverable.findUnique({ where: { id } });
    if (!deliverable) throw new NotFoundException('Livrable non trouvé');

    const fileUrl = `/api/deliverables/uploads/${file.filename}`;

    const attached = await this.prisma.deliverableFile.create({
      data: {
        deliverableId: id,
        fileName: file.originalname,
        fileUrl,
        fileSize: file.size,
        mimeType: file.mimetype,
      },
    });

    await this.auditService.log({
      userId,
      action: 'ATTACH_FILE',
      entityType: 'Deliverable',
      entityId: id,
      details: { fileName: file.originalname } as Record<string, unknown>,
    });

    return attached;
  }

  async deleteFile(fileId: string, userId: string) {
    const file = await this.prisma.deliverableFile.findUnique({ where: { id: fileId } });
    if (!file) throw new NotFoundException('Fichier non trouvé');

    // Supprimer le fichier physique
    const filename = file.fileUrl.split('/').pop()!;
    const filepath = join(process.cwd(), 'uploads', 'deliverables', filename);
    await unlink(filepath).catch(() => null);

    await this.prisma.deliverableFile.delete({ where: { id: fileId } });

    await this.auditService.log({
      userId,
      action: 'DELETE_FILE',
      entityType: 'DeliverableFile',
      entityId: fileId,
      details: { fileName: file.fileName } as Record<string, unknown>,
    });

    return { deleted: true };
  }
}
