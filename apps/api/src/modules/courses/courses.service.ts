import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { AuthUser } from '../../common/types/auth-user.type';
import { ClassesRepository } from '../classes/classes.repository';
import { UsersRepository } from '../users/users.repository';
import { CoursesRepository, CourseWithRelations } from './courses.repository';
import { CreateCourseDto } from './dto/create-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Injectable()
export class CoursesService {
  constructor(
    private readonly coursesRepository: CoursesRepository,
    private readonly classesRepository: ClassesRepository,
    private readonly usersRepository: UsersRepository,
  ) {}

  /** Professors may only manage courses they teach; Admins may manage any course. */
  private assertCanManage(course: CourseWithRelations, actor: AuthUser) {
    if (actor.role === Role.PROFESSOR && course.teacherId !== actor.id) {
      throw new ForbiddenException('You can only manage courses you teach');
    }
  }

  private async assertClassExists(classId: string) {
    const found = await this.classesRepository.findById(classId);
    if (!found) {
      throw new BadRequestException('classId does not reference an existing class');
    }
  }

  private async assertTeacherValid(teacherId: string) {
    const teacher = await this.usersRepository.findById(teacherId);
    if (!teacher || teacher.role !== Role.PROFESSOR) {
      throw new BadRequestException('teacherId must reference an existing user with role PROFESSOR');
    }
  }

  async create(dto: CreateCourseDto, actor: AuthUser): Promise<CourseWithRelations> {
    await this.assertClassExists(dto.classId);

    // A professor creating a course without specifying a teacher is assumed to be teaching it themselves.
    const teacherId = dto.teacherId ?? (actor.role === Role.PROFESSOR ? actor.id : undefined);
    if (teacherId) {
      await this.assertTeacherValid(teacherId);
    }

    const { classId, teacherId: _ignored, ...rest } = dto;
    return this.coursesRepository.create({
      ...rest,
      class: { connect: { id: classId } },
      ...(teacherId ? { teacher: { connect: { id: teacherId } } } : {}),
    });
  }

  async findAll(query: QueryCoursesDto): Promise<PaginatedResult<CourseWithRelations>> {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await this.coursesRepository.findMany({
      skip,
      take: query.limit,
      search: query.search,
      classId: query.classId,
      status: query.status,
    });

    return {
      items,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async findOne(id: string): Promise<CourseWithRelations> {
    const found = await this.coursesRepository.findById(id);
    if (!found) {
      throw new NotFoundException('Course not found');
    }
    return found;
  }

  async update(id: string, dto: UpdateCourseDto, actor: AuthUser): Promise<CourseWithRelations> {
    const current = await this.findOne(id);
    this.assertCanManage(current, actor);

    if (dto.classId) {
      await this.assertClassExists(dto.classId);
    }
    if (dto.teacherId) {
      await this.assertTeacherValid(dto.teacherId);
    }

    const { classId, teacherId, ...rest } = dto;
    return this.coursesRepository.update(id, {
      ...rest,
      ...(classId ? { class: { connect: { id: classId } } } : {}),
      ...(teacherId !== undefined
        ? { teacher: teacherId ? { connect: { id: teacherId } } : { disconnect: true } }
        : {}),
    });
  }

  async remove(id: string, actor: AuthUser): Promise<void> {
    const current = await this.findOne(id);
    this.assertCanManage(current, actor);

    try {
      await this.coursesRepository.delete(id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('Cannot delete a course that already has attendance records');
      }
      throw error;
    }
  }
}
