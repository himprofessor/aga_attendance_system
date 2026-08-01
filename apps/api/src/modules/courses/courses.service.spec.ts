import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { AuthUser } from '../../common/types/auth-user.type';
import { ClassesRepository } from '../classes/classes.repository';
import { UsersRepository } from '../users/users.repository';
import { CoursesRepository, CourseWithRelations } from './courses.repository';
import { CoursesService } from './courses.service';

describe('CoursesService', () => {
  let coursesRepo: jest.Mocked<CoursesRepository>;
  let classesRepo: jest.Mocked<ClassesRepository>;
  let usersRepo: jest.Mocked<UsersRepository>;
  let service: CoursesService;

  const admin: AuthUser = { id: 'admin-1', username: 'admin', role: Role.ADMIN };
  const teacherA: AuthUser = { id: 'teacher-a', username: 'teacherA', role: Role.PROFESSOR };
  const teacherB: AuthUser = { id: 'teacher-b', username: 'teacherB', role: Role.PROFESSOR };

  const courseTaughtByA = {
    id: 'course-1',
    name: 'Python',
    classId: 'class-1',
    teacherId: 'teacher-a',
  } as unknown as CourseWithRelations;

  beforeEach(() => {
    coursesRepo = {
      findMany: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<CoursesRepository>;

    classesRepo = { findById: jest.fn() } as unknown as jest.Mocked<ClassesRepository>;
    usersRepo = { findById: jest.fn() } as unknown as jest.Mocked<UsersRepository>;

    service = new CoursesService(coursesRepo, classesRepo, usersRepo);
  });

  it('rejects creating a course against a non-existent class', async () => {
    classesRepo.findById.mockResolvedValue(null);

    await expect(service.create({ name: 'Python', classId: 'ghost-class' }, admin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('defaults teacherId to the acting professor when none is supplied', async () => {
    classesRepo.findById.mockResolvedValue({ id: 'class-1' } as any);
    usersRepo.findById.mockResolvedValue({ id: 'teacher-a', role: Role.PROFESSOR } as any);
    coursesRepo.create.mockResolvedValue(courseTaughtByA);

    await service.create({ name: 'Python', classId: 'class-1' }, teacherA);

    expect(coursesRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ teacher: { connect: { id: 'teacher-a' } } }),
    );
  });

  it('rejects a teacherId that does not belong to a PROFESSOR', async () => {
    classesRepo.findById.mockResolvedValue({ id: 'class-1' } as any);
    usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT } as any);

    await expect(
      service.create({ name: 'Python', classId: 'class-1', teacherId: 'student-1' }, admin),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows a professor to update their own course', async () => {
    coursesRepo.findById.mockResolvedValue(courseTaughtByA);
    coursesRepo.update.mockResolvedValue(courseTaughtByA);

    await expect(service.update('course-1', { name: 'Python 3' }, teacherA)).resolves.toBeDefined();
  });

  it('blocks a professor from updating a course taught by someone else', async () => {
    coursesRepo.findById.mockResolvedValue(courseTaughtByA);

    await expect(service.update('course-1', { name: 'Hijacked' }, teacherB)).rejects.toThrow(ForbiddenException);
  });

  it('allows an admin to update any course regardless of teacher', async () => {
    coursesRepo.findById.mockResolvedValue(courseTaughtByA);
    coursesRepo.update.mockResolvedValue(courseTaughtByA);

    await expect(service.update('course-1', { name: 'Python 3' }, admin)).resolves.toBeDefined();
  });

  it('throws NotFoundException for an unknown course id', async () => {
    coursesRepo.findById.mockResolvedValue(null);

    await expect(service.findOne('ghost')).rejects.toThrow(NotFoundException);
  });

  it('translates a P2003 FK violation into a ConflictException on delete', async () => {
    coursesRepo.findById.mockResolvedValue(courseTaughtByA);
    coursesRepo.delete.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('FK violation', { code: 'P2003', clientVersion: '5.22.0' }),
    );

    await expect(service.remove('course-1', admin)).rejects.toThrow(ConflictException);
  });
});
