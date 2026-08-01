import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

const CLASS_WITH_COUNTS = {
  include: {
    _count: { select: { students: true, courses: true } },
  },
} satisfies Prisma.ClassDefaultArgs;

export type ClassWithCounts = Prisma.ClassGetPayload<typeof CLASS_WITH_COUNTS>;

const CLASS_STUDENT_FIELDS = {
  id: true,
  username: true,
  email: true,
  firstName: true,
  lastName: true,
  gender: true,
  status: true,
  createdAt: true,
  // Drives the "face registered" column: a student with zero embeddings can
  // never be matched by a scan, so the roster surfaces it before class starts.
  _count: { select: { faceEmbeddings: true } },
} satisfies Prisma.UserSelect;

export type ClassStudent = Prisma.UserGetPayload<{ select: typeof CLASS_STUDENT_FIELDS }>;

const ATTENDANCE_HISTORY_INCLUDE = {
  student: { select: { id: true, username: true, firstName: true, lastName: true } },
  course: { select: { id: true, name: true } },
} satisfies Prisma.AttendanceRecordInclude;

export type ClassAttendanceRecord = Prisma.AttendanceRecordGetPayload<{
  include: typeof ATTENDANCE_HISTORY_INCLUDE;
}>;

interface FindManyParams {
  skip: number;
  take: number;
  search?: string;
}

interface AttendanceHistoryParams {
  classId: string;
  skip: number;
  take: number;
  from?: Date;
  to?: Date;
}

@Injectable()
export class ClassesRepository {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere({ search }: Pick<FindManyParams, 'search'>): Prisma.ClassWhereInput {
    return search ? { name: { contains: search } } : {};
  }

  async findMany(params: FindManyParams): Promise<{ items: ClassWithCounts[]; total: number }> {
    const where = this.buildWhere(params);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.class.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { name: 'asc' },
        ...CLASS_WITH_COUNTS,
      }),
      this.prisma.class.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<ClassWithCounts | null> {
    return this.prisma.class.findUnique({ where: { id }, ...CLASS_WITH_COUNTS });
  }

  findByName(name: string) {
    return this.prisma.class.findUnique({ where: { name } });
  }

  /** Roster for the class detail page. Unpaginated: a class is one teaching group. */
  findStudents(classId: string): Promise<ClassStudent[]> {
    return this.prisma.user.findMany({
      where: { classId, role: Role.STUDENT },
      select: CLASS_STUDENT_FIELDS,
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
  }

  async findAttendanceHistory(
    params: AttendanceHistoryParams,
  ): Promise<{ items: ClassAttendanceRecord[]; total: number }> {
    const where: Prisma.AttendanceRecordWhereInput = {
      // Records hang off courses, so the class link is one hop away.
      course: { classId: params.classId },
      ...(params.from || params.to
        ? { date: { ...(params.from ? { gte: params.from } : {}), ...(params.to ? { lte: params.to } : {}) } }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.attendanceRecord.findMany({
        where,
        skip: params.skip,
        take: params.take,
        include: ATTENDANCE_HISTORY_INCLUDE,
        orderBy: [{ date: 'desc' }, { checkInAt: 'desc' }],
      }),
      this.prisma.attendanceRecord.count({ where }),
    ]);

    return { items, total };
  }

  create(data: Prisma.ClassCreateInput): Promise<ClassWithCounts> {
    return this.prisma.class.create({ data, ...CLASS_WITH_COUNTS });
  }

  update(id: string, data: Prisma.ClassUpdateInput): Promise<ClassWithCounts> {
    return this.prisma.class.update({ where: { id }, data, ...CLASS_WITH_COUNTS });
  }

  delete(id: string) {
    return this.prisma.class.delete({ where: { id } });
  }
}
