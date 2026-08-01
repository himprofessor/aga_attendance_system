import { Injectable } from '@nestjs/common';
import { AttendanceStatus, CourseStatus, Prisma, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { dateKey } from '../../common/utils/time';

export interface MonthGenderCount {
  month: number;
  gender: string | null;
  count: number;
}

export interface ClassAttendanceCount {
  className: string;
  count: number;
}

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getCounts() {
    const today = dateKey();
    const [totalStudents, totalClasses, totalCourses, absenceToday] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { role: Role.STUDENT, status: UserStatus.ACTIVE } }),
      this.prisma.class.count(),
      this.prisma.course.count({ where: { status: CourseStatus.ACTIVE } }),
      this.prisma.attendanceRecord.count({ where: { date: today, status: AttendanceStatus.ABSENT } }),
    ]);
    return { totalStudents, totalClasses, totalCourses, absenceToday };
  }

  /** Attended (PRESENT/LATE) record counts per month and gender for one year - feeds the year line chart. */
  async attendanceByMonthAndGender(year: number): Promise<MonthGenderCount[]> {
    const rows = await this.prisma.$queryRaw<{ month: number; gender: string | null; count: bigint }[]>(
      Prisma.sql`
        SELECT MONTH(ar.date) AS month, u.gender AS gender, COUNT(*) AS count
        FROM attendance_records ar
        JOIN users u ON u.id = ar.studentId
        WHERE YEAR(ar.date) = ${year}
          AND ar.status IN ('PRESENT', 'LATE')
        GROUP BY MONTH(ar.date), u.gender
        ORDER BY month ASC
      `,
    );
    return rows.map((r) => ({ month: Number(r.month), gender: r.gender, count: Number(r.count) }));
  }

  /** Attended (PRESENT/LATE) record counts per class within a date range - feeds the per-class bar chart. */
  async attendanceByClass(from: Date, to: Date): Promise<ClassAttendanceCount[]> {
    const rows = await this.prisma.$queryRaw<{ className: string; count: bigint }[]>(
      Prisma.sql`
        SELECT c.name AS className, COUNT(*) AS count
        FROM attendance_records ar
        JOIN courses co ON co.id = ar.courseId
        JOIN classes c ON c.id = co.classId
        WHERE ar.date >= ${from} AND ar.date <= ${to}
          AND ar.status IN ('PRESENT', 'LATE')
        GROUP BY c.id, c.name
        ORDER BY c.name ASC
      `,
    );
    return rows.map((r) => ({ className: r.className, count: Number(r.count) }));
  }
}
