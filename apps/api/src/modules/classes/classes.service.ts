import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { ClassAttendanceRecord, ClassesRepository, ClassStudent, ClassWithCounts } from './classes.repository';
import { CreateClassDto } from './dto/create-class.dto';
import { QueryClassAttendanceDto } from './dto/query-class-attendance.dto';
import { QueryClassesDto } from './dto/query-classes.dto';
import { UpdateClassDto } from './dto/update-class.dto';

@Injectable()
export class ClassesService {
  constructor(private readonly classesRepository: ClassesRepository) {}

  private assertValidTimeRange(startTime: string, endTime: string) {
    if (startTime >= endTime) {
      throw new BadRequestException('endTime must be after startTime');
    }
  }

  async create(dto: CreateClassDto): Promise<ClassWithCounts> {
    this.assertValidTimeRange(dto.startTime, dto.endTime);

    const existing = await this.classesRepository.findByName(dto.name);
    if (existing) {
      throw new ConflictException('A class with this name already exists');
    }

    return this.classesRepository.create(dto);
  }

  async findAll(query: QueryClassesDto): Promise<PaginatedResult<ClassWithCounts>> {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await this.classesRepository.findMany({
      skip,
      take: query.limit,
      search: query.search,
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

  async findOne(id: string): Promise<ClassWithCounts> {
    const found = await this.classesRepository.findById(id);
    if (!found) {
      throw new NotFoundException('Class not found');
    }
    return found;
  }

  async findStudents(id: string): Promise<ClassStudent[]> {
    await this.findOne(id);
    return this.classesRepository.findStudents(id);
  }

  async findAttendanceHistory(
    id: string,
    query: QueryClassAttendanceDto,
  ): Promise<PaginatedResult<ClassAttendanceRecord>> {
    await this.findOne(id);

    if (query.from && query.to && query.from > query.to) {
      throw new BadRequestException('"to" date must not be earlier than "from" date');
    }

    const skip = (query.page - 1) * query.limit;
    const { items, total } = await this.classesRepository.findAttendanceHistory({
      classId: id,
      skip,
      take: query.limit,
      from: query.from,
      to: query.to,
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

  async update(id: string, dto: UpdateClassDto): Promise<ClassWithCounts> {
    const current = await this.findOne(id);

    const startTime = dto.startTime ?? current.startTime;
    const endTime = dto.endTime ?? current.endTime;
    this.assertValidTimeRange(startTime, endTime);

    if (dto.name && dto.name !== current.name) {
      const existing = await this.classesRepository.findByName(dto.name);
      if (existing) {
        throw new ConflictException('A class with this name already exists');
      }
    }

    return this.classesRepository.update(id, dto);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    try {
      await this.classesRepository.delete(id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('Cannot delete a class that still has courses assigned to it');
      }
      throw error;
    }
  }
}
