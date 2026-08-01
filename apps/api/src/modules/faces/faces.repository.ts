import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

const FACE_SUMMARY_SELECT = {
  id: true,
  imageKey: true,
  createdAt: true,
} satisfies Prisma.FaceEmbeddingSelect;

export type FaceSummary = Prisma.FaceEmbeddingGetPayload<{ select: typeof FACE_SUMMARY_SELECT }>;

@Injectable()
export class FacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(studentId: string, imageKey: string, embedding: number[]): Promise<FaceSummary> {
    return this.prisma.faceEmbedding.create({
      data: { studentId, imageKey, embedding },
      select: FACE_SUMMARY_SELECT,
    });
  }

  findManyByStudent(studentId: string): Promise<FaceSummary[]> {
    return this.prisma.faceEmbedding.findMany({
      where: { studentId },
      select: FACE_SUMMARY_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.faceEmbedding.findUnique({ where: { id } });
  }

  async findEmbeddingsByStudent(studentId: string): Promise<number[][]> {
    const rows = await this.prisma.faceEmbedding.findMany({
      where: { studentId },
      select: { embedding: true },
    });
    return rows.map((row) => row.embedding as number[]);
  }

  delete(id: string) {
    return this.prisma.faceEmbedding.delete({ where: { id } });
  }

  countByStudent(studentId: string): Promise<number> {
    return this.prisma.faceEmbedding.count({ where: { studentId } });
  }
}
