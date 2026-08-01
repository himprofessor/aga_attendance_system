import { currentHHMM, startOfDay, todayAt } from './time';

describe('time utils', () => {
  it('todayAt sets the hours/minutes of the reference date', () => {
    const reference = new Date('2026-03-05T00:00:00');
    const result = todayAt('08:30', reference);
    expect(result.getHours()).toBe(8);
    expect(result.getMinutes()).toBe(30);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(2);
    expect(result.getDate()).toBe(5);
  });

  it('startOfDay zeroes out the time portion', () => {
    const reference = new Date('2026-03-05T14:23:45');
    const result = startOfDay(reference);
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it('dateKey pins the local calendar date to UTC midnight (for MySQL DATE columns)', () => {
    const { dateKey } = require('./time');
    const reference = new Date(2026, 7, 1, 23, 59); // Aug 1 local, late evening
    const result = dateKey(reference);
    expect(result.toISOString()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('currentHHMM formats with zero-padding', () => {
    expect(currentHHMM(new Date('2026-03-05T08:05:00'))).toBe('08:05');
    expect(currentHHMM(new Date('2026-03-05T23:59:00'))).toBe('23:59');
    expect(currentHHMM(new Date('2026-03-05T00:00:00'))).toBe('00:00');
  });
});
