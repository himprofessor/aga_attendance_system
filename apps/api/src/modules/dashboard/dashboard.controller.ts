import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { DashboardService } from './dashboard.service';
import { QueryRangeDto, QueryYearDto } from './dto/query-dashboard.dto';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(Role.ADMIN, Role.PROFESSOR)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Dashboard stat cards: total students/classes/courses, absence today' })
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get('attendance-by-month')
  @ApiOperation({ summary: '"Attendant of the year" line chart data (per month, by gender)' })
  getAttendanceByMonth(@Query() query: QueryYearDto) {
    return this.dashboardService.getAttendanceByMonth(query.year);
  }

  @Get('attendance-by-class')
  @ApiOperation({ summary: '"Attendant of each class" bar chart data (defaults to the current month)' })
  getAttendanceByClass(@Query() query: QueryRangeDto) {
    return this.dashboardService.getAttendanceByClass(query.from, query.to);
  }
}
