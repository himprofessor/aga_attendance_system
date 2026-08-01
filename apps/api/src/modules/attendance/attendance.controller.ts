import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { imageFileFilter, MAX_IMAGE_SIZE_BYTES } from '../../common/utils/image-file-filter';
import { AttendanceService } from './attendance.service';
import { OverrideAttendanceDto } from './dto/override-attendance.dto';
import { QueryAttendanceRecordsDto } from './dto/query-attendance-records.dto';
import { ScanAttendanceDto } from './dto/scan-attendance.dto';

@ApiTags('attendance')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(Role.ADMIN, Role.PROFESSOR)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('scan')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Submit a captured camera frame to be matched against a course roster' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['courseId', 'image'],
      properties: {
        courseId: { type: 'string', description: 'Course the scan is being taken for' },
        image: { type: 'string', format: 'binary', description: 'JPEG/PNG/WEBP camera frame, max 5MB' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
      fileFilter: imageFileFilter,
    }),
  )
  scan(@Body() dto: ScanAttendanceDto, @CurrentUser() user: AuthUser, @UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('An "image" file is required');
    }
    return this.attendanceService.scan(dto.courseId, file, user);
  }

  @Get('records')
  @ApiOperation({ summary: "List a course's attendance records for one day (defaults to today)" })
  listRecords(@Query() query: QueryAttendanceRecordsDto, @CurrentUser() user: AuthUser) {
    return this.attendanceService.listRecords(query.courseId, query.date, user);
  }

  @Patch('records/:id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Override an attendance record (Admin only, audited)' })
  overrideRecord(@Param('id') id: string, @Body() dto: OverrideAttendanceDto, @CurrentUser() user: AuthUser) {
    return this.attendanceService.overrideRecord(id, dto.status, dto.reason, user);
  }
}
