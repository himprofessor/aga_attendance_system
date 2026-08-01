import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AiClientService } from '../../infra/ai-client/ai-client.service';
import { StorageService } from '../../infra/storage/storage.service';
import { extensionForMimeType, sniffImageType } from '../../common/utils/image-file-filter';
import { AuthUser } from '../../common/types/auth-user.type';
import { UsersRepository } from '../users/users.repository';
import { FaceSummary, FacesRepository } from './faces.repository';

const REASON_MESSAGES: Record<string, string> = {
  invalid_image: 'The uploaded file is not a valid image',
  no_face_detected: 'No face could be detected in the image',
  face_too_small: 'The detected face is too small - move closer to the camera',
};

@Injectable()
export class FacesService {
  constructor(
    private readonly facesRepository: FacesRepository,
    private readonly usersRepository: UsersRepository,
    private readonly aiClient: AiClientService,
    private readonly storage: StorageService,
  ) {}

  private async assertStudentExists(studentId: string) {
    const student = await this.usersRepository.findById(studentId);
    if (!student || student.role !== Role.STUDENT) {
      throw new NotFoundException('Student not found');
    }
  }

  private assertCanView(studentId: string, actor: AuthUser) {
    if (actor.role === Role.STUDENT && actor.id !== studentId) {
      throw new ForbiddenException('You can only view your own registered faces');
    }
  }

  async registerFace(studentId: string, file: Express.Multer.File): Promise<FaceSummary> {
    await this.assertStudentExists(studentId);

    // The Multer filter only checks the client-declared mimetype; verify the
    // real content before forwarding it anywhere.
    if (!sniffImageType(file.buffer)) {
      throw new BadRequestException('The uploaded file is not a valid JPEG, PNG, or WEBP image');
    }

    const result = await this.aiClient.registerFace(file.buffer);
    if (!result.faceDetected || !result.embedding) {
      throw new BadRequestException(REASON_MESSAGES[result.reason ?? ''] ?? 'Face registration failed');
    }

    const imageKey = await this.storage.save(file.buffer, `faces/${studentId}`, extensionForMimeType(file.mimetype));
    return this.facesRepository.create(studentId, imageKey, result.embedding);
  }

  async listFaces(studentId: string, actor: AuthUser): Promise<FaceSummary[]> {
    await this.assertStudentExists(studentId);
    this.assertCanView(studentId, actor);
    return this.facesRepository.findManyByStudent(studentId);
  }

  async deleteFace(studentId: string, embeddingId: string): Promise<void> {
    const found = await this.facesRepository.findById(embeddingId);
    if (!found || found.studentId !== studentId) {
      throw new NotFoundException('Registered face not found');
    }

    await this.facesRepository.delete(embeddingId);
    await this.storage.delete(found.imageKey);
  }
}
