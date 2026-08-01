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

  it('translates a P2003 FK violation into a ConflictException on delete', async () => {
    repo.findById.mockResolvedValue({ id: 'c1', name: 'A01' } as any);
    repo.delete.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('FK violation', { code: 'P2003', clientVersion: '5.22.0' }),
    );

    await expect(service.remove('c1')).rejects.toThrow(ConflictException);
  });
});
