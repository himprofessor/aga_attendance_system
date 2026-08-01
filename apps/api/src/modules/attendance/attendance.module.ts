import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AttendanceController } from './attendance.controller';
import { AttendanceRepository } from './attendance.repository';
import { AttendanceSchedulerService } from './attendance-scheduler.service';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [NotificationsModule],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceRepository, AttendanceSchedulerService],
  exports: [AttendanceRepository],
})
export class AttendanceModule {}
