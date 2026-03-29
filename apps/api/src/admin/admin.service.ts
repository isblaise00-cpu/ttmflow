import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ── USERS ────────────────────────────────────────────────────────────────

  async listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, firstName: true, lastName: true, fullName: true,
        department: true, function: true, role: true, isActive: true,
        lastLoginAt: true, createdAt: true,
        committeeMemberships: {
          include: { committee: { select: { id: true, name: true, type: true } } },
        },
      },
    });
  }

  async updateUserRole(userId: string, role: UserRole) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    return this.prisma.user.update({ where: { id: userId }, data: { role } });
  }

  async toggleUserActive(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
    });
  }

  async resetPassword(userId: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    if (newPassword.length < 8) throw new BadRequestException('Le mot de passe doit faire au moins 8 caractères');
    const hash = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } });
    return { success: true };
  }

  // ── COMMITTEES ────────────────────────────────────────────────────────────

  async listCommittees() {
    return this.prisma.committee.findMany({
      orderBy: { name: 'asc' },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true, fullName: true, email: true, department: true, role: true,
              },
            },
          },
        },
      },
    });
  }

  async listUsersForCommittees() {
    return this.prisma.user.findMany({
      where: { isActive: true },
      orderBy: { fullName: 'asc' },
      select: {
        id: true, fullName: true, email: true, department: true, role: true,
        committeeMemberships: {
          select: { committeeId: true, id: true },
        },
      },
    });
  }

  /** Met à jour les appartenances d'un utilisateur à plusieurs comités */
  async updateUserCommittees(userId: string, committeeIds: string[]) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    // Supprimer toutes les appartenances actuelles
    await this.prisma.committeeMember.deleteMany({ where: { userId } });

    if (committeeIds.length === 0) {
      // Si plus aucun comité → repasser en OWNER si besoin
      if (user.role === 'COMMITTEE_MEMBER') {
        await this.prisma.user.update({ where: { id: userId }, data: { role: 'OWNER' } });
      }
      return { updated: true };
    }

    // Créer les nouvelles appartenances
    await this.prisma.committeeMember.createMany({
      data: committeeIds.map((committeeId) => ({ userId, committeeId })),
      skipDuplicates: true,
    });

    // Passer l'utilisateur en COMMITTEE_MEMBER s'il ne l'est pas déjà
    if (user.role !== 'COMMITTEE_MEMBER' && user.role !== 'ADMIN') {
      await this.prisma.user.update({ where: { id: userId }, data: { role: 'COMMITTEE_MEMBER' } });
    }

    return { updated: true };
  }

  // ── AUDIT LOGS ────────────────────────────────────────────────────────────

  async listAuditLogs(filters?: {
    userId?: string;
    entityType?: string;
    entityId?: string;
    limit?: number;
  }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(filters?.userId ? { userId: filters.userId } : {}),
        ...(filters?.entityType ? { entityType: filters.entityType } : {}),
        ...(filters?.entityId ? { entityId: filters.entityId } : {}),
      },
      orderBy: { timestamp: 'desc' },
      take: filters?.limit ?? 200,
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
      },
    });
  }
}
