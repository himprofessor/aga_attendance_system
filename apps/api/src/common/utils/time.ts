/**
 * All times here are server-local. This is a single-institution deployment
 * (see Phase 1 decision) so one timezone is assumed - set the container's
 * TZ environment variable to the institution's timezone in production
 * (see Phase 10 Docker config).
 */

export function todayAt(hhmm: string, reference: Date = new Date()): Date {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const result = new Date(reference);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export function startOfDay(reference: Date = new Date()): Date {
  const result = new Date(reference);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Calendar-date key for MySQL DATE columns: the LOCAL calendar date pinned
 * to UTC midnight. Prisma serializes DateTime values as UTC before MySQL
 * casts them to DATE, so local-midnight values would land on the previous
 * calendar day for any timezone east of UTC. Every read/write against
 * AttendanceRecord.date must go through this.
 */
export function dateKey(reference: Date = new Date()): Date {
  return new Date(Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate()));
}

/** First day of the reference date's local month, as a DATE-column key. */
export function monthStartKey(reference: Date = new Date()): Date {
  return new Date(Date.UTC(reference.getFullYear(), reference.getMonth(), 1));
}

export function currentHHMM(reference: Date = new Date()): string {
  const hh = String(reference.getHours()).padStart(2, '0');
  const mm = String(reference.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
