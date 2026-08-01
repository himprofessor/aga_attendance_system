import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { QueryReportDto } from './dto/query-report.dto';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('attendance')
  @ApiOperation({
    summary:
      'Attendance report (Attendant Report page). Admin: all records; Professor: own courses; Student: own records.',
  })
  getReport(@Query() query: QueryReportDto, @CurrentUser() user: AuthUser) {
    return this.reportsService.getReport(query, user);
  }

  @Get('attendance/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export the attendance report as CSV (opens in Excel)' })
  async exportReport(@Query() query: QueryReportDto, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const csv = await this.reportsService.exportCsv(query, user);
    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="attendance-report-${date}.csv"`);
    res.send(csv);
  }
}
