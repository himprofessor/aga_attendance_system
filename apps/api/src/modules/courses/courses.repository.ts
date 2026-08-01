import { Injectable } from '@nestjs/common';
import { CourseStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

const COURSE_WITH_RELATIONS = {
  include: {
    class: { select: { id: true, name: true } },
    teacher: { select: { id: true, firstName: true, lastName: true, username: true } },
  },
} satisfies Prisma.CourseDefaultArgs;

export type CourseWithRelations = Prisma.CourseGetPayload<typeof COURSE_WITH_RELATIONS>;

interface FindManyParams {
  skip: number;
  take: number;
  search?: string;
  classId?: string;
  status?: CourseStatus;
}

@Injectable()
export class CoursesRepository {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere({ search, classId, status }: Omit<FindManyParams, 'skip' | 'take'>): Prisma.CourseWhereInput {
    return {
      classId,
      status,
      ...(search ? { name: { contains: search } } : {}),
    };
  }

  async findMany(params: FindManyParams): Promise<{ items: CourseWithRelations[]; total: number }> {
    const where = this.buildWhere(params);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { createdAt: 'desc' },
        ...COURSE_WITH_RELATIONS,
      }),
      this.prisma.course.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<CourseWithRelations | null> {
    return this.prisma.course.findUnique({ where: { id }, ...COURSE_WITH_RELATIONS });
  }

  create(data: Prisma.CourseCreateInput): Promise<CourseWithRelations> {
    return this.prisma.course.create({ data, ...COURSE_WITH_RELATIONS });
  }

  update(id: string, data: Prisma.CourseUpdateInput): Promise<CourseWithRelations> {
    return this.prisma.course.update({ where: { id }, data, ...COURSE_WITH_RELATIONS });
  }

  delete(id: string) {
    return this.prisma.course.delete({ where: { id } });
  }
}
