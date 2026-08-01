import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { PasswordService } from '../auth/password.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { SafeUser, UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
  ) {}

  async create(dto: CreateUserDto): Promise<SafeUser> {
    const [existingUsername, existingEmail] = await Promise.all([
      this.usersRepository.findByUsername(dto.username),
      this.usersRepository.findByEmail(dto.email),
    ]);

    if (existingUsername) {
      throw new ConflictException('Username is already taken');
    }
    if (existingEmail) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const { password: _password, classId, ...rest } = dto;

    return this.usersRepository.create({
      ...rest,
      passwordHash,
      ...(classId ? { class: { connect: { id: classId } } } : {}),
    });
  }

  async findAll(query: QueryUsersDto): Promise<PaginatedResult<SafeUser>> {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await this.usersRepository.findMany({
      skip,
      take: query.limit,
      search: query.search,
      role: query.role,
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

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<SafeUser> {
    await this.findOne(id);

    if (dto.email) {
      const existing = await this.usersRepository.findByEmail(dto.email);
      if (existing && existing.id !== id) {
        throw new ConflictException('Email is already registered');
      }
    }

    const { classId, ...rest } = dto;
    return this.usersRepository.update(id, {
      ...rest,
      ...(classId !== undefined ? { class: classId ? { connect: { id: classId } } : { disconnect: true } } : {}),
    });
  }

  async updateProfile(id: string, dto: UpdateProfileDto): Promise<SafeUser> {
    await this.findOne(id);

    if (dto.email) {
      const existing = await this.usersRepository.findByEmail(dto.email);
      if (existing && existing.id !== id) {
        throw new ConflictException('Email is already registered');
      }
    }

    return this.usersRepository.update(id, dto);
  }

  async changePassword(id: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.usersRepository.findByIdWithPassword(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const matches = await this.passwordService.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.usersRepository.updatePasswordHash(id, passwordHash);
  }

  async deactivate(id: string): Promise<SafeUser> {
    await this.findOne(id);
    return this.usersRepository.deactivate(id);
  }
}
