import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthUser } from '../../common/types/auth-user.type';
import { FacesRepository } from './faces.repository';
import { FacesService, MAX_FACES_PER_STUDENT } from './faces.service';

describe('FacesService', () => {
  const student: AuthUser = { id: 'student-1', username: 'vatey', role: Role.STUDENT };
  const otherStudent: AuthUser = { id: 'student-2', username: 'sovan', role: Role.STUDENT };
  const admin: AuthUser = { id: 'admin-1', username: 'admin', role: Role.ADMIN };
  // Starts with the JPEG magic bytes so it passes the sniffImageType() content check.
  const file = {
    buffer: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('fake')]),
    mimetype: 'image/jpeg',
  } as Express.Multer.File;

  let facesRepo: jest.Mocked<FacesRepository>;
  let usersRepo: { findById: jest.Mock };
  let aiClient: { registerFace: jest.Mock };
  let storage: { save: jest.Mock; delete: jest.Mock };
  let service: FacesService;

  beforeEach(() => {
    facesRepo = {
      create: jest.fn(),
      findManyByStudent: jest.fn(),
      findById: jest.fn(),
      delete: jest.fn(),
      countByStudent: jest.fn(),
      findEmbeddingsByStudent: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<FacesRepository>;

    usersRepo = { findById: jest.fn() };
    aiClient = { registerFace: jest.fn() };
    storage = { save: jest.fn().mockResolvedValue('faces/student-1/uuid.jpg'), delete: jest.fn() };

    service = new FacesService(facesRepo, usersRepo as any, aiClient as any, storage as any);
  });

  describe('registerFace', () => {
    it('rejects registration for a non-existent student', async () => {
      usersRepo.findById.mockResolvedValue(null);
      await expect(service.registerFace('ghost', file)).rejects.toThrow(NotFoundException);
    });

    it('rejects registration for a user that is not a STUDENT', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'x', role: Role.PROFESSOR });
      await expect(service.registerFace('x', file)).rejects.toThrow(NotFoundException);
    });

    it('rejects when the AI service detects no face', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      aiClient.registerFace.mockResolvedValue({ faceDetected: false, reason: 'no_face_detected' });

      await expect(service.registerFace('student-1', file)).rejects.toThrow(BadRequestException);
      expect(storage.save).not.toHaveBeenCalled();
    });

    it('stores the image and embedding on success', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      aiClient.registerFace.mockResolvedValue({ faceDetected: true, embedding: [0.1, 0.2], detScore: 0.95 });
      facesRepo.create.mockResolvedValue({ id: 'face-1', imageKey: 'faces/student-1/uuid.jpg', createdAt: new Date() });

      const result = await service.registerFace('student-1', file);

      expect(storage.save).toHaveBeenCalledWith(file.buffer, 'faces/student-1', 'jpg');
      expect(facesRepo.create).toHaveBeenCalledWith('student-1', 'faces/student-1/uuid.jpg', [0.1, 0.2]);
      expect(result.id).toBe('face-1');
    });

    it('skips a photo that is nearly identical to one already registered', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      facesRepo.findEmbeddingsByStudent.mockResolvedValue([[0.1, 0.2]]);
      aiClient.registerFace.mockResolvedValue({ faceDetected: true, embedding: [0.1, 0.2], detScore: 0.95 });

      await expect(service.registerFace('student-1', file)).rejects.toThrow(ConflictException);
      expect(facesRepo.create).not.toHaveBeenCalled();
      expect(storage.save).not.toHaveBeenCalled();
    });

    it('accepts a photo of the same person at a different angle', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      facesRepo.findEmbeddingsByStudent.mockResolvedValue([[1, 0]]);
      aiClient.registerFace.mockResolvedValue({ faceDetected: true, embedding: [0.8, 0.6], detScore: 0.95 });
      facesRepo.create.mockResolvedValue({ id: 'face-2', imageKey: 'k', createdAt: new Date() });

      await expect(service.registerFace('student-1', file)).resolves.toMatchObject({ id: 'face-2' });
    });

    it('refuses to exceed the per-student face cap', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      facesRepo.findEmbeddingsByStudent.mockResolvedValue(
        Array.from({ length: MAX_FACES_PER_STUDENT }, (_, i) => [i, 1]),
      );

      await expect(service.registerFace('student-1', file)).rejects.toThrow(ConflictException);
      expect(aiClient.registerFace).not.toHaveBeenCalled();
    });
  });

  describe('listFaces', () => {
    it('allows a student to view their own registered faces', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      facesRepo.findManyByStudent.mockResolvedValue([]);

      await expect(service.listFaces('student-1', student)).resolves.toEqual([]);
    });

    it('blocks a student from viewing another student"s registered faces', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });

      await expect(service.listFaces('student-1', otherStudent)).rejects.toThrow(ForbiddenException);
    });

    it('allows an admin to view any student"s registered faces', async () => {
      usersRepo.findById.mockResolvedValue({ id: 'student-1', role: Role.STUDENT });
      facesRepo.findManyByStudent.mockResolvedValue([]);

      await expect(service.listFaces('student-1', admin)).resolves.toEqual([]);
    });
  });

  describe('deleteFace', () => {
    it('throws NotFoundException when the embedding does not belong to the given student', async () => {
      facesRepo.findById.mockResolvedValue({ id: 'face-1', studentId: 'someone-else' } as any);

      await expect(service.deleteFace('student-1', 'face-1')).rejects.toThrow(NotFoundException);
    });

    it('deletes the DB row and the stored file', async () => {
      facesRepo.findById.mockResolvedValue({ id: 'face-1', studentId: 'student-1', imageKey: 'faces/student-1/uuid.jpg' } as any);

      await service.deleteFace('student-1', 'face-1');

      expect(facesRepo.delete).toHaveBeenCalledWith('face-1');
      expect(storage.delete).toHaveBeenCalledWith('faces/student-1/uuid.jpg');
    });
  });
});
