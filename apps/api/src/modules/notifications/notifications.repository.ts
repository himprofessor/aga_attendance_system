import { Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  createManyForUsers(userIds: string[], type: NotificationType, message: string, unknownFaceLogId?: string) {
    if (userIds.length === 0) {
      return Promise.resolve({ count: 0 });
    }
    return this.prisma.notification.createMany({
      data: userIds.map((userId) => ({ userId, type, message, unknownFaceLogId })),
    });
  }

  findManyForUser(userId: string, unreadOnly: boolean) {
    return this.prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(id: string, userId: string): Promise<boolean> {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    return result.count > 0;
  }
}
