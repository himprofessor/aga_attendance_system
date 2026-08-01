import { DashboardRepository } from './dashboard.repository';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let repo: jest.Mocked<DashboardRepository>;
  let service: DashboardService;

  beforeEach(() => {
    repo = {
      getCounts: jest.fn(),
      attendanceByMonthAndGender: jest.fn(),
      attendanceByClass: jest.fn(),
    } as unknown as jest.Mocked<DashboardRepository>;

    service = new DashboardService(repo);
  });

  it('returns 12 months with gender splits, zero-filled for months without data', async () => {
    repo.attendanceByMonthAndGender.mockResolvedValue([
      { month: 1, gender: 'MALE', count: 10 },
      { month: 1, gender: 'FEMALE', count: 12 },
      { month: 3, gender: null, count: 2 },
    ]);

    const result = await service.getAttendanceByMonth(2026);

    expect(result.year).toBe(2026);
    expect(result.points).toHaveLength(12);
    expect(result.points[0]).toEqual({ month: 'January', male: 10, female: 12, other: 0 });
    expect(result.points[2]).toEqual({ month: 'March', male: 0, female: 0, other: 2 });
    expect(result.points[5]).toEqual({ month: 'June', male: 0, female: 0, other: 0 });
  });

  it('defaults to the current year when none is given', async () => {
    repo.attendanceByMonthAndGender.mockResolvedValue([]);

    const result = await service.getAttendanceByMonth(undefined);

    expect(result.year).toBe(new Date().getFullYear());
    expect(repo.attendanceByMonthAndGender).toHaveBeenCalledWith(new Date().getFullYear());
  });

  it('defaults the class chart range to the current month', async () => {
    repo.attendanceByClass.mockResolvedValue([{ className: 'A01', count: 7 }]);

    const result = await service.getAttendanceByClass(undefined, undefined);

    const now = new Date();
    expect(result.from.getUTCDate()).toBe(1);
    expect(result.from.getUTCMonth()).toBe(now.getMonth());
    expect(result.bars).toEqual([{ className: 'A01', count: 7 }]);
  });
});
