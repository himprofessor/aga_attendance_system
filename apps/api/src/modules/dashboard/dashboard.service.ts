import { Injectable } from '@nestjs/common';
import { dateKey, monthStartKey } from '../../common/utils/time';
import { DashboardRepository } from './dashboard.repository';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface MonthlyAttendancePoint {
  month: string;
  male: number;
  female: number;
  other: number;
}

@Injectable()
export class DashboardService {
  constructor(private readonly dashboardRepository: DashboardRepository) {}

  getStats() {
    return this.dashboardRepository.getCounts();
  }

  /** Shapes the "Attendant of the year" line chart: one point per month, split by gender. */
  async getAttendanceByMonth(year?: number): Promise<{ year: number; points: MonthlyAttendancePoint[] }> {
    const resolvedYear = year ?? new Date().getFullYear();
    const groups = await this.dashboardRepository.attendanceByMonthAndGender(resolvedYear);

    const points: MonthlyAttendancePoint[] = MONTH_NAMES.map((month) => ({ month, male: 0, female: 0, other: 0 }));
    for (const group of groups) {
      const point = points[group.month - 1];
      if (!point) continue;
      if (group.gender === 'MALE') point.male += group.count;
      else if (group.gender === 'FEMALE') point.female += group.count;
      else point.other += group.count;
    }

    return { year: resolvedYear, points };
  }

  /** Shapes the "Attendant of each class" bar chart. Defaults to the current month. */
  async getAttendanceByClass(from?: Date, to?: Date) {
    const now = new Date();
    const rangeFrom = from ?? monthStartKey(now);
    const rangeTo = to ?? dateKey(now);

    const bars = await this.dashboardRepository.attendanceByClass(rangeFrom, rangeTo);
    return { from: rangeFrom, to: rangeTo, bars };
  }
}
