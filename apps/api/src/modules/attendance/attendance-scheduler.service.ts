import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { currentHHMM } from '../../common/utils/time';
import { AttendanceService } from './attendance.service';

/**
 * Every minute, checks whether any active course's class session just
 * ended and, if so, auto-checks-out present/late students and marks
 * anyone never scanned as absent - see Phase 1's "auto check-out" and
 * "grace-period" decisions. All operations here are idempotent (unique
 * constraint on attendance_records + null-checkOutAt filtering), so
 * re-running for the same minute/course is always safe.
 */
@Injectable()
export class AttendanceSchedulerService {
  private readonly logger = new Logger(AttendanceSchedulerService.name);

  constructor(private readonly attendanceService: AttendanceService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleSessionClose(): Promise<void> {
    const hhmm = currentHHMM();
    const courses = await this.attendanceService.findCoursesEndingAt(hhmm);

    for (const course of courses) {
      try {
        await this.attendanceService.closeSession(course.id, course.classId);
      } catch (error) {
        this.logger.error(`Failed to close session for course ${course.id}: ${(error as Error).message}`);
      }
    }
  }
}
