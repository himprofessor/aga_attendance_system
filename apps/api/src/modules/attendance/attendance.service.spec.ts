import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, Role } from '@prisma/client';
import { AuthUser } from '../../common/types/auth-user.type';
import { AttendanceRepository } from './attendance.repository';
import { AttendanceService } from './attendance.service';

describe('AttendanceService', () => {
  const admin: AuthUser = { id: 'admin-1', username: 'admin', role: Role.ADMIN };
  const teacherA: AuthUser = { id: 'teacher-a', username: 'teacherA', role: Role.PROFESSOR };
  const teacherB: AuthUser = { id: 'teacher-b', username: 'teacherB', role: Role.PROFESSOR };

  const course = {
    id: 'course-1',
    name: 'Python',
    classId: 'class-1',
    teacherId: 'teacher-a',
    class: { id: 'class-1', name: 'A01', startTime: '08:00', endTime: '09:00' },
  };

  const roster = [
    {
      id: 'student-1',
      firstName: 'Vatey',
      lastName: 'Student',
      faceEmbeddings: [{ embedding: [1, 0, 0] }],
    },
    {
      id: 'student-no-face',
      firstName: 'NoFace',
      lastName: 'Student',
      faceEmbeddings: [],
    },
  ];

  let repo: jest.Mocked<AttendanceRepository>;
  let aiClient: { recognizeFace: jest.Mock };
  let storage: { save: jest.Mock; delete: jest.Mock };
  let notifications: { notifyAdmins: jest.Mock };
  let config: { get: jest.Mock };
  let service: AttendanceService;
  // Starts with the JPEG magic bytes so it passes the sniffImageType() content check.
  const file = {
    buffer: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('fake-image')]),
    mimetype: 'image/jpeg',
  } as Express.Multer.File;

  beforeEach(() => {
    repo = {
      findCourseWithClass: jest.fn(),
      findRosterWithEmbeddings: jest.fn(),
      findRosterStudentIds: jest.fn(),
      findRecordForDate: jest.fn(),
      createRecord: jest.fn(),
      touchCheckOut: jest.fn(),
      createUnknownFaceLog: jest.fn(),
      findRecordedStudentIdsForCourseOnDate: jest.fn(),
      findOpenRecordsForCourseOnDate: jest.fn(),
      closeOutRecords: jest.fn(),
      markAbsentees: jest.fn(),
      findActiveCoursesEndingAt: jest.fn(),
    } as unknown as jest.Mocked<AttendanceRepository>;

    aiClient = { recognizeFace: jest.fn() };
    storage = { save: jest.fn().mockResolvedValue('unknown/course-1/some-uuid.jpg'), delete: jest.fn() };
    notifications = { notifyAdmins: jest.fn() };
    config = { get: jest.fn().mockReturnValue(10) };

    service = new AttendanceService(repo, aiClient as any, storage as any, notifications as any, config as any);

    repo.findCourseWithClass.mockResolvedValue(course as any);
    repo.findRosterWithEmbeddings.mockResolvedValue(roster as any);
  });

  it('throws NotFoundException for a non-existent course', async () => {
    repo.findCourseWithClass.mockResolvedValue(null);
    await expect(service.scan('ghost', file, admin)).rejects.toThrow(NotFoundException);
  });

  it('blocks a professor from scanning a course they do not teach', async () => {
    await expect(service.scan('course-1', file, teacherB)).rejects.toThrow(ForbiddenException);
  });

  it('allows the teaching professor to scan', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: false, confidence: 0, reason: 'no_face_detected' });
    await expect(service.scan('course-1', file, teacherA)).resolves.toBeDefined();
  });

  it('returns "no_face" without touching the DB when no face is detected', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: false, confidence: 0, reason: 'no_face_detected' });

    const result = await service.scan('course-1', file, admin);

    expect(result.outcome).toBe('no_face');
    expect(repo.createUnknownFaceLog).not.toHaveBeenCalled();
    expect(notifications.notifyAdmins).not.toHaveBeenCalled();
  });

  it('returns "no_face" when no roster students have a registered face (no_candidates)', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: false, confidence: 0, reason: 'no_candidates' });

    const result = await service.scan('course-1', file, admin);

    expect(result.outcome).toBe('no_face');
    expect(repo.createUnknownFaceLog).not.toHaveBeenCalled();
  });

  it('logs an unknown face and notifies admins when a real face does not match the roster', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: false, confidence: 0.3, reason: 'below_threshold' });
    repo.createUnknownFaceLog.mockResolvedValue({ id: 'log-1' } as any);

    const result = await service.scan('course-1', file, admin);

    expect(result.outcome).toBe('unknown_face');
    expect(storage.save).toHaveBeenCalledWith(file.buffer, 'unknown/course-1', 'jpg');
    expect(repo.createUnknownFaceLog).toHaveBeenCalledTimes(1);
    expect(notifications.notifyAdmins).toHaveBeenCalledTimes(1);
  });

  it('marks a student PRESENT when scanned within the grace period', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: true, studentId: 'student-1', confidence: 0.9 });
    repo.findRecordForDate.mockResolvedValue(null);
    repo.createRecord.mockResolvedValue({} as any);

    jest.useFakeTimers().setSystemTime(new Date('2026-03-05T08:05:00'));
    const result = await service.scan('course-1', file, admin);
    jest.useRealTimers();

    expect(result.outcome).toBe('marked_present');
    expect(repo.createRecord).toHaveBeenCalledWith(
      'student-1',
      'course-1',
      expect.any(Date),
      AttendanceStatus.PRESENT,
      expect.any(Date),
    );
  });

  it('marks a student LATE when scanned after the grace period', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: true, studentId: 'student-1', confidence: 0.9 });
    repo.findRecordForDate.mockResolvedValue(null);
    repo.createRecord.mockResolvedValue({} as any);

    jest.useFakeTimers().setSystemTime(new Date('2026-03-05T08:25:00')); // 25 min after 08:00, grace is 10 min
    const result = await service.scan('course-1', file, admin);
    jest.useRealTimers();

    expect(result.outcome).toBe('marked_late');
    expect(repo.createRecord).toHaveBeenCalledWith(
      'student-1',
      'course-1',
      expect.any(Date),
      AttendanceStatus.LATE,
      expect.any(Date),
    );
  });

  it('treats a re-scan of an already-marked student as a check-out touch, not a new record', async () => {
    aiClient.recognizeFace.mockResolvedValue({ matched: true, studentId: 'student-1', confidence: 0.9 });
    repo.findRecordForDate.mockResolvedValue({ id: 'record-1', status: AttendanceStatus.PRESENT } as any);

    const result = await service.scan('course-1', file, admin);

    expect(result.outcome).toBe('already_marked');
    expect(repo.createRecord).not.toHaveBeenCalled();
    expect(repo.touchCheckOut).toHaveBeenCalledWith('record-1', expect.any(Date));
  });

  describe('listRecords', () => {
    beforeEach(() => {
      ;(repo as any).findRecordsForCourseOnDate = jest.fn().mockResolvedValue([{ id: 'rec-1' }])
    })

    it('blocks a professor from listing records for a course they do not teach', async () => {
      await expect(service.listRecords('course-1', undefined, teacherB)).rejects.toThrow(ForbiddenException)
    })

    it('returns the day records for the teaching professor', async () => {
      await expect(service.listRecords('course-1', undefined, teacherA)).resolves.toEqual([{ id: 'rec-1' }])
    })
  })

  describe('closeSession', () => {
    it('checks out open records and marks unrecorded roster students absent', async () => {
      repo.findOpenRecordsForCourseOnDate.mockResolvedValue([{ id: 'record-1' }, { id: 'record-2' }] as any);
      repo.findRosterStudentIds.mockResolvedValue([{ id: 'student-1' }, { id: 'student-2' }, { id: 'student-3' }] as any);
      repo.findRecordedStudentIdsForCourseOnDate.mockResolvedValue(new Set(['student-1']));

      await service.closeSession('course-1', 'class-1');

      expect(repo.closeOutRecords).toHaveBeenCalledWith(['record-1', 'record-2'], expect.any(Date));
      expect(repo.markAbsentees).toHaveBeenCalledWith('course-1', expect.any(Date), ['student-2', 'student-3']);
    });
  });
});
