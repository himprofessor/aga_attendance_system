import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { FacesController } from './faces.controller';
import { FacesRepository } from './faces.repository';
import { FacesService } from './faces.service';

@Module({
  imports: [UsersModule],
  controllers: [FacesController],
  providers: [FacesService, FacesRepository],
  exports: [FacesRepository],
})
export class FacesModule {}
