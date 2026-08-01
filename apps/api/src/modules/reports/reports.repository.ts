import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

export interface ReportFilters {
  from?: Date;
  to?: Date;
  classId?: string;
  courseId?: string;
  /** Restrict to courses taught by this professor (role scoping). */
  teacherId?: string;
  /** Restrict to a single student's own records (role scoping). */
  studentId?: string;
}

export interface RawReportGroup {
  studentId: string;
  courseId: string;
  status: string;
  count: number;
}

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(filters: ReportFilters): Prisma.AttendanceRecordWhereInput {
    return {
      ...(filters.from || filters.to
        ? { date: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } }
        : {}),
      ...(filters.courseId ? { courseId: filters.courseId } : {}),
      ...(filters.studentId ? { studentId: filters.studentId } : {}),
      course: {
        ...(filters.classId ? { classId: filters.classId } : {}),
        ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
      },
    };
  }

  /** Grouped counts per (student, course, status) - assembled into report rows by the service. */
  async groupByStudentCourseStatus(filters: ReportFilters): Promise<RawReportGroup[]> {
    const groups = await this.prisma.attendanceRecord.groupBy({
      by: ['studentId', 'courseId', 'status'],
      where: this.buildWhere(filters),
      _count: { _all: true },
    });

    return groups.map((g) => ({
      studentId: g.studentId,
      courseId: g.courseId,
      status: g.status,
      count: g._count._all,
    }));
  }

  async findStudentAndCourseInfo(studentIds: string[], courseIds: string[]) {
    const [students, courses] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { id: { in: studentIds } },
        select: { id: true, firstName: true, lastName: true, username: true, class: { select: { name: true } } },
      }),
      this.prisma.course.findMany({
        where: { id: { in: courseIds } },
        select: { id: true, name: true, class: { select: { name: true } } },
      }),
    ]);
    return { students, courses };
  }
}
