import { Module } from '@nestjs/common';
import { ClassesModule } from '../classes/classes.module';
import { UsersModule } from '../users/users.module';
import { CoursesController } from './courses.controller';
import { CoursesRepository } from './courses.repository';
import { CoursesService } from './courses.service';

@Module({
  imports: [ClassesModule, UsersModule],
  controllers: [CoursesController],
  providers: [CoursesService, CoursesRepository],
  exports: [CoursesRepository, CoursesService],
})
export class CoursesModule {}
