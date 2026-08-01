import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, Role } from '@prisma/client';
import { UsersRepository } from '../users/users.repository';
import { NotificationsRepository } from './notifications.repository';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly usersRepository: UsersRepository,
  ) {}

  async notifyAdmins(message: string, unknownFaceLogId?: string): Promise<void> {
    const adminIds = await this.usersRepository.findIdsByRole(Role.ADMIN);
    await this.notificationsRepository.createManyForUsers(
      adminIds,
      NotificationType.UNKNOWN_FACE,
      message,
      unknownFaceLogId,
    );
  }

  findMyNotifications(userId: string, unreadOnly: boolean) {
    return this.notificationsRepository.findManyForUser(userId, unreadOnly);
  }

  async markRead(id: string, userId: string): Promise<void> {
    const updated = await this.notificationsRepository.markRead(id, userId);
    if (!updated) {
      throw new NotFoundException('Notification not found');
    }
  }
}
