import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationType, CommitteeType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    content: string,
    link?: string,
  ) {
    return this.prisma.notification.create({
      data: { userId, type, title, content, link, isRead: false },
    });
  }

  async findAll(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) {
      throw new NotFoundException('Notification non trouvée');
    }
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { updated: true };
  }

  // Notifier tous les membres d'un comité
  async notifyCommittee(
    committeeType: CommitteeType,
    type: NotificationType,
    title: string,
    content: string,
    link?: string,
  ) {
    const members = await this.prisma.committeeMember.findMany({
      where: { committee: { type: committeeType } },
      select: { userId: true },
    });

    await Promise.all(
      members.map((m) => this.create(m.userId, type, title, content, link)),
    );
  }

  async notifyUser(
    userId: string,
    type: NotificationType,
    title: string,
    content: string,
    link?: string,
  ) {
    return this.create(userId, type, title, content, link);
  }
}
