import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AttendanceStatus, Role } from '@prisma/client';
import { AiClientService } from '../../infra/ai-client/ai-client.service';
import { RecognizeCandidate } from '../../infra/ai-client/ai-client.types';
import { StorageService } from '../../infra/storage/storage.service';
import { AuthUser } from '../../common/types/auth-user.type';
import { extensionForMimeType, sniffImageType } from '../../common/utils/image-file-filter';
import { dateKey, todayAt } from '../../common/utils/time';
import { NotificationsService } from '../notifications/notifications.service';
import { AttendanceRepository } from './attendance.repository';

export type ScanOutcome = 'marked_present' | 'marked_late' | 'already_marked' | 'unknown_face' | 'no_face';

export interface ScanResult {
  outcome: ScanOutcome;
  studentId?: string;
  studentName?: string;
  confidence?: number;
  message: string;
}

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);

  constructor(
    private readonly attendanceRepository: AttendanceRepository,
    private readonly aiClient: AiClientService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  private async loadCourseForScan(courseId: string, actor: AuthUser) {
    const course = await this.attendanceRepository.findCourseWithClass(courseId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (actor.role === Role.PROFESSOR && course.teacherId !== actor.id) {
      throw new ForbiddenException('You can only scan attendance for courses you teach');
    }
    return course;
  }

  private computeStatus(classStartTime: string, now: Date): AttendanceStatus {
    const graceMinutes = this.config.get<number>('ATTENDANCE_GRACE_MINUTES', 10);
    const graceDeadline = todayAt(classStartTime, now);
    graceDeadline.setMinutes(graceDeadline.getMinutes() + graceMinutes);
    return now <= graceDeadline ? AttendanceStatus.PRESENT : AttendanceStatus.LATE;
  }

  async scan(courseId: string, file: Express.Multer.File, actor: AuthUser): Promise<ScanResult> {
    const course = await this.loadCourseForScan(courseId, actor);

    if (!sniffImageType(file.buffer)) {
      throw new BadRequestException('The uploaded frame is not a valid JPEG, PNG, or WEBP image');
    }

    const roster = await this.attendanceRepository.findRosterWithEmbeddings(course.classId);
    const candidates: RecognizeCandidate[] = roster
      .filter((student) => student.faceEmbeddings.length > 0)
      .map((student) => ({
        studentId: student.id,
        embeddings: student.faceEmbeddings.map((e) => e.embedding as number[]),
      }));

    const result = await this.aiClient.recognizeFace(file.buffer, candidates);

    if (!result.matched || !result.studentId) {
      if (result.reason === 'no_face_detected' || result.reason === 'invalid_image' || result.reason === 'face_too_small') {
        return { outcome: 'no_face', message: 'No face detected in the captured frame - try again' };
      }
      if (result.reason === 'no_candidates') {
        return {
          outcome: 'no_face',
          message: 'None of the students in this class have a registered face photo yet',
        };
      }

      // reason === 'below_threshold': a real face was detected but didn't match anyone on the roster.
      const imageKey = await this.storage.save(file.buffer, `unknown/${courseId}`, extensionForMimeType(file.mimetype));
      const log = await this.attendanceRepository.createUnknownFaceLog(courseId, imageKey, result.confidence);
      await this.notifications.notifyAdmins(
        `Unrecognized face scanned for course "${course.name}" (confidence ${(result.confidence * 100).toFixed(0)}%)`,
        log.id,
      );
      return { outcome: 'unknown_face', confidence: result.confidence, message: 'Face not recognized - logged for review' };
    }

    const student = roster.find((s) => s.id === result.studentId);
    const studentName = student ? `${student.firstName} ${student.lastName}` : undefined;
    const now = new Date();
    const today = dateKey(now);

    const existing = await this.attendanceRepository.findRecordForDate(result.studentId, courseId, today);
    if (existing) {
      await this.attendanceRepository.touchCheckOut(existing.id, now);
      return {
        outcome: 'already_marked',
        studentId: result.studentId,
        studentName,
        confidence: result.confidence,
        message: `${studentName ?? 'Student'} was already marked ${existing.status.toLowerCase()} today`,
      };
    }

    const status = this.computeStatus(course.class.startTime, now);
    await this.attendanceRepository.createRecord(result.studentId, courseId, today, status, now);

    return {
      outcome: status === AttendanceStatus.PRESENT ? 'marked_present' : 'marked_late',
      studentId: result.studentId,
      studentName,
      confidence: result.confidence,
      message: `${studentName ?? 'Student'} marked ${status.toLowerCase()}`,
    };
  }

  /** Called by the scheduler (see attendance-scheduler.service.ts) when a course's class session ends. */
  async closeSession(courseId: string, classId: string): Promise<void> {
    const now = new Date();
    const today = dateKey(now);

    const openRecords = await this.attendanceRepository.findOpenRecordsForCourseOnDate(courseId, today);
    await this.attendanceRepository.closeOutRecords(
      openRecords.map((r) => r.id),
      now,
    );

    const roster = await this.attendanceRepository.findRosterStudentIds(classId);
    const alreadyRecorded = await this.attendanceRepository.findRecordedStudentIdsForCourseOnDate(courseId, today);
    const absentees = roster.map((s) => s.id).filter((id) => !alreadyRecorded.has(id));

    await this.attendanceRepository.markAbsentees(courseId, today, absentees);

    if (openRecords.length > 0 || absentees.length > 0) {
      this.logger.log(
        `Closed session for course ${courseId}: checked out ${openRecords.length}, marked ${absentees.length} absent`,
      );
    }
  }

  async findCoursesEndingAt(hhmm: string) {
    return this.attendanceRepository.findActiveCoursesEndingAt(hhmm);
  }

  /** Day view for the Scan Attendant table. Professors may only view courses they teach. */
  async listRecords(courseId: string, date: Date | undefined, actor: AuthUser) {
    await this.loadCourseForScan(courseId, actor);
    const dayKey = date ? dateKey(date) : dateKey();
    return this.attendanceRepository.findRecordsForCourseOnDate(courseId, dayKey);
  }

  /** Admin.overrideAttendance from the UML (FR22): corrects a record and leaves an audit trail. */
  async overrideRecord(recordId: string, status: AttendanceStatus, reason: string, actor: AuthUser) {
    const record = await this.attendanceRepository.findRecordById(recordId);
    if (!record) {
      throw new NotFoundException('Attendance record not found');
    }

    const [updated] = await this.attendanceRepository.overrideRecord(recordId, status, reason, actor.id, record.status);
    return updated;
  }
}
