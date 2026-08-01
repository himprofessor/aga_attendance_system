import { Injectable } from '@nestjs/common';
import { AttendanceStatus, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

@Injectable()
export class AttendanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  findCourseWithClass(courseId: string) {
    return this.prisma.course.findUnique({
      where: { id: courseId },
      include: { class: true },
    });
  }

  findRosterWithEmbeddings(classId: string) {
    return this.prisma.user.findMany({
      where: { role: Role.STUDENT, classId, status: UserStatus.ACTIVE },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        faceEmbeddings: { select: { embedding: true } },
      },
    });
  }

  findRosterStudentIds(classId: string): Promise<{ id: string }[]> {
    return this.prisma.user.findMany({
      where: { role: Role.STUDENT, classId, status: UserStatus.ACTIVE },
      select: { id: true },
    });
  }

  findRecordForDate(studentId: string, courseId: string, date: Date) {
    return this.prisma.attendanceRecord.findUnique({
      where: { studentId_courseId_date: { studentId, courseId, date } },
    });
  }

  createRecord(studentId: string, courseId: string, date: Date, status: AttendanceStatus, checkInAt: Date) {
    return this.prisma.attendanceRecord.create({
      data: { studentId, courseId, date, status, checkInAt },
    });
  }

  touchCheckOut(id: string, checkOutAt: Date) {
    return this.prisma.attendanceRecord.update({ where: { id }, data: { checkOutAt } });
  }

  createUnknownFaceLog(courseId: string, imageKey: string, confidence: number | undefined) {
    return this.prisma.unknownFaceLog.create({ data: { courseId, imageKey, confidence } });
  }

  async findRecordedStudentIdsForCourseOnDate(courseId: string, date: Date): Promise<Set<string>> {
    const records = await this.prisma.attendanceRecord.findMany({
      where: { courseId, date },
      select: { studentId: true },
    });
    return new Set(records.map((r) => r.studentId));
  }

  findOpenRecordsForCourseOnDate(courseId: string, date: Date) {
    return this.prisma.attendanceRecord.findMany({
      where: { courseId, date, checkInAt: { not: null }, checkOutAt: null },
      select: { id: true },
    });
  }

  async closeOutRecords(ids: string[], checkOutAt: Date): Promise<void> {
    if (ids.length === 0) return;
    await this.prisma.attendanceRecord.updateMany({
      where: { id: { in: ids } },
      data: { checkOutAt },
    });
  }

  async markAbsentees(courseId: string, date: Date, studentIds: string[]): Promise<void> {
    if (studentIds.length === 0) return;
    await this.prisma.attendanceRecord.createMany({
      data: studentIds.map((studentId) => ({
        studentId,
        courseId,
        date,
        status: AttendanceStatus.ABSENT,
      })),
      skipDuplicates: true,
    });
  }

  findActiveCoursesEndingAt(hhmm: string) {
    return this.prisma.course.findMany({
      where: { status: 'ACTIVE', class: { endTime: hhmm } },
      select: { id: true, classId: true },
    });
  }

  findRecordById(id: string) {
    return this.prisma.attendanceRecord.findUnique({ where: { id } });
  }

  /** Day view for the Scan Attendant table: all of a course's records for one date, newest check-in first. */
  findRecordsForCourseOnDate(courseId: string, date: Date) {
    return this.prisma.attendanceRecord.findMany({
      where: { courseId, date },
      include: {
        student: { select: { id: true, username: true, firstName: true, lastName: true, role: true } },
      },
      orderBy: { checkInAt: 'desc' },
    });
  }

  /** Applies an admin override and writes the audit entry in one transaction. */
  overrideRecord(id: string, status: AttendanceStatus, reason: string, actorId: string, previousStatus: AttendanceStatus) {
    return this.prisma.$transaction([
      this.prisma.attendanceRecord.update({
        where: { id },
        data: { status, overriddenById: actorId, overrideReason: reason },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'ATTENDANCE_OVERRIDE',
          targetType: 'AttendanceRecord',
          targetId: id,
          metadata: { from: previousStatus, to: status, reason },
        },
      }),
    ]);
  }
}
