import { Injectable } from '@nestjs/common';
import { Prisma, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

export const SAFE_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  firstName: true,
  lastName: true,
  dob: true,
  gender: true,
  nationality: true,
  school: true,
  department: true,
  province: true,
  description: true,
  role: true,
  status: true,
  avatarUrl: true,
  classId: true,
  createdAt: true,
  updatedAt: true,
  lastSeenAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof SAFE_USER_SELECT }>;

interface FindManyParams {
  skip: number;
  take: number;
  search?: string;
  role?: Role;
  status?: UserStatus;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere({ search, role, status }: Omit<FindManyParams, 'skip' | 'take'>): Prisma.UserWhereInput {
    return {
      role,
      status,
      ...(search
        ? {
            OR: [
              { username: { contains: search } },
              { email: { contains: search } },
              { firstName: { contains: search } },
              { lastName: { contains: search } },
            ],
          }
        : {}),
    };
  }

  async findMany(params: FindManyParams): Promise<{ items: SafeUser[]; total: number }> {
    const where = this.buildWhere(params);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: params.skip,
        take: params.take,
        select: SAFE_USER_SELECT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<SafeUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: SAFE_USER_SELECT });
  }

  findByIdWithPassword(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByUsername(username: string) {
    return this.prisma.user.findUnique({ where: { username } });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findIdsByRole(role: Role): Promise<string[]> {
    const users = await this.prisma.user.findMany({
      where: { role, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    return users.map((u) => u.id);
  }

  create(data: Prisma.UserCreateInput): Promise<SafeUser> {
    return this.prisma.user.create({ data, select: SAFE_USER_SELECT });
  }

  update(id: string, data: Prisma.UserUpdateInput): Promise<SafeUser> {
    return this.prisma.user.update({ where: { id }, data, select: SAFE_USER_SELECT });
  }

  updatePasswordHash(id: string, passwordHash: string): Promise<SafeUser> {
    return this.prisma.user.update({ where: { id }, data: { passwordHash }, select: SAFE_USER_SELECT });
  }

  /**
   * Users with attendance history/audit entries can't be hard-deleted
   * (protected by FK Restrict, by design - see Phase 3). Deactivation is
   * the supported "delete" action from the User Management UI.
   */
  deactivate(id: string): Promise<SafeUser> {
    return this.prisma.user.update({ where: { id }, data: { status: UserStatus.INACTIVE }, select: SAFE_USER_SELECT });
  }
}
