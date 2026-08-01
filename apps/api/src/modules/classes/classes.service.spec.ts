import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ClassesRepository } from './classes.repository';
import { ClassesService } from './classes.service';

describe('ClassesService', () => {
  let repo: jest.Mocked<ClassesRepository>;
  let service: ClassesService;

  beforeEach(() => {
    repo = {
      findMany: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      findStudents: jest.fn(),
      findAttendanceHistory: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<ClassesRepository>;

    service = new ClassesService(repo);
  });

  it('rejects creating a class where endTime is not after startTime', async () => {
    await expect(
      service.create({ name: 'A01', startTime: '10:00', endTime: '09:00' }),
    ).rejects.toThrow(BadRequestException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate class name', async () => {
    repo.findByName.mockResolvedValue({ id: 'c1' } as any);

    await expect(
      service.create({ name: 'A01', startTime: '08:00', endTime: '09:00' }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a class with a valid time range and unique name', async () => {
    repo.findByName.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 'c1', name: 'A01' } as any);

    const result = await service.create({ name: 'A01', startTime: '08:00', endTime: '09:00' });

    expect(result.id).toBe('c1');
    expect(repo.create).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException for an unknown class id', async () => {
    repo.findById.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when listing students of an unknown class', async () => {
    repo.findById.mockResolvedValue(null);

    await expect(service.findStudents('missing')).rejects.toThrow(NotFoundException);
    expect(repo.findStudents).not.toHaveBeenCalled();
  });

  it('returns the roster for an existing class', async () => {
    repo.findById.mockResolvedValue({ id: 'c1', name: 'ML01' } as any);
    repo.findStudents.mockResolvedValue([{ id: 's1', username: 'vatey' }] as any);

    const students = await service.findStudents('c1');

    expect(students).toHaveLength(1);
    expect(repo.findStudents).toHaveBeenCalledWith('c1');
  });

  it('paginates attendance history and reports total pages', async () => {
    repo.findById.mockResolvedValue({ id: 'c1', name: 'ML01' } as any);
    repo.findAttendanceHistory.mockResolvedValue({ items: [{ id: 'r1' }] as any, total: 25 });

    const result = await service.findAttendanceHistory('c1', { page: 2, limit: 10 });

    expect(result.meta).toEqual({ total: 25, page: 2, limit: 10, totalPages: 3 });
    expect(repo.findAttendanceHistory).toHaveBeenCalledWith(
      expect.objectContaining({ classId: 'c1', skip: 10, take: 10 }),
    );
  });

  it('rejects an attendance history range where "to" precedes "from"', async () => {
    repo.findById.mockResolvedValue({ id: 'c1', name: 'ML01' } as any);

    await expect(
      service.findAttendanceHistory('c1', {
        page: 1,
        limit: 10,
        from: new Date('2026-08-10'),
        to: new Date('2026-08-01'),
      }),
    ).rejects.toThrow(BadRequestException);
    expect(repo.findAttendanceHistory).not.toHaveBeenCalled();
  });

  it('translates a P2003 FK violation into a ConflictException on delete', async () => {
    repo.findById.mockResolvedValue({ id: 'c1', name: 'A01' } as any);
    repo.delete.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('FK violation', { code: 'P2003', clientVersion: '5.22.0' }),
    );

    await expect(service.remove('c1')).rejects.toThrow(ConflictException);
  });
});
