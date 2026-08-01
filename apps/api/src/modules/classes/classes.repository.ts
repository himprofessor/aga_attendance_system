import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

const CLASS_WITH_COUNTS = {
  include: {
    _count: { select: { students: true, courses: true } },
  },
} satisfies Prisma.ClassDefaultArgs;

export type ClassWithCounts = Prisma.ClassGetPayload<typeof CLASS_WITH_COUNTS>;

interface FindManyParams {
  skip: number;
  take: number;
  search?: string;
}

@Injectable()
export class ClassesRepository {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere({ search }: Pick<FindManyParams, 'search'>): Prisma.ClassWhereInput {
    return search ? { name: { contains: search } } : {};
  }

  async findMany(params: FindManyParams): Promise<{ items: ClassWithCounts[]; total: number }> {
    const where = this.buildWhere(params);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.class.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { name: 'asc' },
        ...CLASS_WITH_COUNTS,
      }),
      this.prisma.class.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<ClassWithCounts | null> {
    return this.prisma.class.findUnique({ where: { id }, ...CLASS_WITH_COUNTS });
  }

  findByName(name: string) {
    return this.prisma.class.findUnique({ where: { name } });
  }

  create(data: Prisma.ClassCreateInput): Promise<ClassWithCounts> {
    return this.prisma.class.create({ data, ...CLASS_WITH_COUNTS });
  }

  update(id: string, data: Prisma.ClassUpdateInput): Promise<ClassWithCounts> {
    return this.prisma.class.update({ where: { id }, data, ...CLASS_WITH_COUNTS });
  }

  delete(id: string) {
    return this.prisma.class.delete({ where: { id } });
  }
}
