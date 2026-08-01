import { Role } from '@prisma/client';
import { AuthUser } from '../../common/types/auth-user.type';
import { ReportsRepository } from './reports.repository';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const admin: AuthUser = { id: 'admin-1', username: 'admin', role: Role.ADMIN };
  const professor: AuthUser = { id: 'teacher-1', username: 'kosoma', role: Role.PROFESSOR };
  const student: AuthUser = { id: 'student-1', username: 'vatey', role: Role.STUDENT };

  let repo: jest.Mocked<ReportsRepository>;
  let service: ReportsService;

  const groups = [
    { studentId: 'student-1', courseId: 'course-1', status: 'PRESENT', count: 5 },
    { studentId: 'student-1', courseId: 'course-1', status: 'LATE', count: 2 },
    { studentId: 'student-1', courseId: 'course-1', status: 'ABSENT', count: 1 },
    { studentId: 'student-2', courseId: 'course-1', status: 'PRESENT', count: 4 },
    { studentId: 'student-2', courseId: 'course-1', status: 'LEAVE', count: 3 },
  ];

  const info = {
    students: [
      { id: 'student-1', firstName: 'Vatey', lastName: 'Student', username: 'vatey', class: { name: 'A01' } },
      { id: 'student-2', firstName: 'Sovan', lastName: 'Student', username: 'sovan', class: { name: 'A01' } },
    ],
    courses: [{ id: 'course-1', name: 'Python', class: { name: 'A01' } }],
  };

  beforeEach(() => {
    repo = {
      groupByStudentCourseStatus: jest.fn().mockResolvedValue(groups),
      findStudentAndCourseInfo: jest.fn().mockResolvedValue(info),
    } as unknown as jest.Mocked<ReportsRepository>;

    service = new ReportsService(repo);
  });

  it('assembles one row per (student, course) with per-status counts', async () => {
    const result = await service.getReport({ page: 1, limit: 10 } as any, admin);

    expect(result.meta.total).toBe(2);
    const vatey = result.items.find((r) => r.username === 'vatey')!;
    expect(vatey).toMatchObject({ actualAttendance: 5, late: 2, absence: 1, leave: 0, courseName: 'Python', className: 'A01' });
    const sovan = result.items.find((r) => r.username === 'sovan')!;
    expect(sovan).toMatchObject({ actualAttendance: 4, leave: 3, late: 0, absence: 0 });
  });

  it('scopes professor queries to their own courses', async () => {
    await service.getReport({ page: 1, limit: 10 } as any, professor);
    expect(repo.groupByStudentCourseStatus).toHaveBeenCalledWith(expect.objectContaining({ teacherId: 'teacher-1' }));
  });

  it('scopes student queries to their own records', async () => {
    await service.getReport({ page: 1, limit: 10 } as any, student);
    expect(repo.groupByStudentCourseStatus).toHaveBeenCalledWith(expect.objectContaining({ studentId: 'student-1' }));
  });

  it('does not scope admin queries', async () => {
    await service.getReport({ page: 1, limit: 10 } as any, admin);
    const filters = repo.groupByStudentCourseStatus.mock.calls[0][0];
    expect(filters.teacherId).toBeUndefined();
    expect(filters.studentId).toBeUndefined();
  });

  it('paginates assembled rows', async () => {
    const page1 = await service.getReport({ page: 1, limit: 1 } as any, admin);
    const page2 = await service.getReport({ page: 2, limit: 1 } as any, admin);

    expect(page1.items).toHaveLength(1);
    expect(page2.items).toHaveLength(1);
    expect(page1.items[0].studentId).not.toBe(page2.items[0].studentId);
    expect(page1.meta.totalPages).toBe(2);
  });

  it('returns an empty result when there are no records', async () => {
    repo.groupByStudentCourseStatus.mockResolvedValue([]);

    const result = await service.getReport({ page: 1, limit: 10 } as any, admin);

    expect(result.items).toEqual([]);
    expect(result.meta.total).toBe(0);
    expect(repo.findStudentAndCourseInfo).not.toHaveBeenCalled();
  });

  describe('exportCsv', () => {
    it('produces a CSV with a header row and one line per report row', async () => {
      const csv = await service.exportCsv({} as any, admin);
      const lines = csv.split('\r\n');

      expect(lines[0]).toBe('No,Name,Username,Class,Course,Actual Attendance,Late,Leave,Absence');
      expect(lines).toHaveLength(3);
      expect(lines[1]).toContain('Python');
    });

    it('escapes values containing commas or quotes', async () => {
      repo.groupByStudentCourseStatus.mockResolvedValue([
        { studentId: 'student-3', courseId: 'course-1', status: 'PRESENT', count: 1 },
      ]);
      repo.findStudentAndCourseInfo.mockResolvedValue({
        students: [
          { id: 'student-3', firstName: 'Ann, "The Ace"', lastName: 'Lee', username: 'ann', class: { name: 'A01' } },
        ],
        courses: [{ id: 'course-1', name: 'Python', class: { name: 'A01' } }],
      } as any);

      const csv = await service.exportCsv({} as any, admin);

      expect(csv).toContain('"Ann, ""The Ace"" Lee"');
    });
  });
});
