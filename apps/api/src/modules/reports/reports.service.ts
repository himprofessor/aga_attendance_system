import { Injectable } from '@nestjs/common';
import { AttendanceStatus, Role } from '@prisma/client';
import { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { AuthUser } from '../../common/types/auth-user.type';
import { QueryReportDto } from './dto/query-report.dto';
import { ReportFilters, ReportsRepository } from './reports.repository';

export interface ReportRow {
  studentId: string;
  studentName: string;
  username: string;
  className: string;
  courseId: string;
  courseName: string;
  actualAttendance: number; // PRESENT count
  late: number;
  leave: number;
  absence: number;
}

@Injectable()
export class ReportsService {
  constructor(private readonly reportsRepository: ReportsRepository) {}

  /** Applies role-based scoping on top of the requested filters. */
  private scopeFilters(query: QueryReportDto, actor: AuthUser): ReportFilters {
    const base: ReportFilters = {
      from: query.from,
      to: query.to,
      classId: query.classId,
      courseId: query.courseId,
    };

    if (actor.role === Role.PROFESSOR) {
      return { ...base, teacherId: actor.id };
    }
    if (actor.role === Role.STUDENT) {
      return { ...base, studentId: actor.id };
    }
    return base;
  }

  private async assembleRows(filters: ReportFilters): Promise<ReportRow[]> {
    const groups = await this.reportsRepository.groupByStudentCourseStatus(filters);
    if (groups.length === 0) {
      return [];
    }

    const studentIds = [...new Set(groups.map((g) => g.studentId))];
    const courseIds = [...new Set(groups.map((g) => g.courseId))];
    const { students, courses } = await this.reportsRepository.findStudentAndCourseInfo(studentIds, courseIds);

    const studentById = new Map(students.map((s) => [s.id, s]));
    const courseById = new Map(courses.map((c) => [c.id, c]));

    const rowByKey = new Map<string, ReportRow>();
    for (const group of groups) {
      const key = `${group.studentId}:${group.courseId}`;
      let row = rowByKey.get(key);
      if (!row) {
        const student = studentById.get(group.studentId);
        const course = courseById.get(group.courseId);
        row = {
          studentId: group.studentId,
          studentName: student ? `${student.firstName} ${student.lastName}` : group.studentId,
          username: student?.username ?? '',
          className: course?.class.name ?? student?.class?.name ?? '',
          courseId: group.courseId,
          courseName: course?.name ?? group.courseId,
          actualAttendance: 0,
          late: 0,
          leave: 0,
          absence: 0,
        };
        rowByKey.set(key, row);
      }

      switch (group.status) {
        case AttendanceStatus.PRESENT:
          row.actualAttendance = group.count;
          break;
        case AttendanceStatus.LATE:
          row.late = group.count;
          break;
        case AttendanceStatus.LEAVE:
          row.leave = group.count;
          break;
        case AttendanceStatus.ABSENT:
          row.absence = group.count;
          break;
      }
    }

    return [...rowByKey.values()].sort(
      (a, b) => a.className.localeCompare(b.className) || a.studentName.localeCompare(b.studentName),
    );
  }

  async getReport(query: QueryReportDto, actor: AuthUser): Promise<PaginatedResult<ReportRow>> {
    const rows = await this.assembleRows(this.scopeFilters(query, actor));

    const total = rows.length;
    const start = (query.page - 1) * query.limit;
    const items = rows.slice(start, start + query.limit);

    return {
      items,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  /** Full (unpaginated) report as CSV - opens directly in Excel, per the spec's "excel-sheet" output. */
  async exportCsv(query: QueryReportDto, actor: AuthUser): Promise<string> {
    const rows = await this.assembleRows(this.scopeFilters(query, actor));

    const escape = (value: string | number): string => {
      const text = String(value);
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };

    const header = ['No', 'Name', 'Username', 'Class', 'Course', 'Actual Attendance', 'Late', 'Leave', 'Absence'];
    const lines = rows.map((row, index) =>
      [
        index + 1,
        row.studentName,
        row.username,
        row.className,
        row.courseName,
        row.actualAttendance,
        row.late,
        row.leave,
        row.absence,
      ]
        .map(escape)
        .join(','),
    );

    return [header.join(','), ...lines].join('\r\n');
  }
}
