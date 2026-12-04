/**
 * Pure helpers behind the P2 data visualisations (timelines, monthly bars,
 * rating distributions, lifecycle steppers). No I/O — safe for tests.
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM" month key in Malaysia time. */
export function mytMonthKey(date: Date): string {
  const shifted = new Date(date.getTime() + MYT_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" day key in Malaysia time. */
export function mytDayKey(date: Date): string {
  return new Date(date.getTime() + MYT_OFFSET_MS).toISOString().slice(0, 10);
}

/** Midnight (MYT) of the day containing `date`, as a UTC instant. */
export function startOfMytDay(date: Date): Date {
  const key = mytDayKey(date);
  return new Date(Date.parse(`${key}T00:00:00Z`) - MYT_OFFSET_MS);
}

export interface MonthBucket {
  key: string;
  label: string;
  value: number;
  count: number;
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The last `months` calendar months ending at `now` (MYT), oldest first, with values summed per month. */
export function bucketByMonth(
  items: Array<{ date: Date; value: number }>,
  now: Date,
  months = 6
): MonthBucket[] {
  const shifted = new Date(now.getTime() + MYT_OFFSET_MS);
  const buckets: MonthBucket[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    buckets.push({ key, label: MONTH_LABELS[d.getUTCMonth()], value: 0, count: 0 });
  }
  const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
  for (const item of items) {
    const i = index.get(mytMonthKey(item.date));
    if (i === undefined) continue;
    buckets[i].value = Math.round((buckets[i].value + item.value) * 10) / 10;
    buckets[i].count += 1;
  }
  return buckets;
}

export interface DayBucket {
  key: string;
  value: number;
}

/** Daily counts for the `days` days ending today (MYT), oldest first. */
export function bucketByDay(dates: Date[], now: Date, days = 14): DayBucket[] {
  const today = startOfMytDay(now).getTime();
  const buckets: DayBucket[] = [];
  for (let i = days - 1; i >= 0; i -= 1) buckets.push({ key: mytDayKey(new Date(today - i * DAY_MS)), value: 0 });
  const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
  for (const date of dates) {
    const i = index.get(mytDayKey(date));
    if (i !== undefined) buckets[i].value += 1;
  }
  return buckets;
}

/** Count of ratings per star, index 0 = 5 stars … index 4 = 1 star. */
export function ratingDistribution(ratings: number[]): Array<{ stars: number; count: number }> {
  return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: ratings.filter((r) => r === stars).length }));
}

/** Fraction (0–1) of `value` within [start, end], clamped. */
export function positionInRange(value: number, start: number, end: number): number {
  if (end <= start) return 0;
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

export const APPLICATION_LIFECYCLE = [
  "Applied",
  "Selected",
  "Checked in",
  "Checked out",
  "Verified",
] as const;

export interface LifecycleState {
  /** Index of the current step in APPLICATION_LIFECYCLE, or -1 when the journey ended early. */
  current: number;
  /** Set when the application left the happy path. */
  ended: "Not selected" | "Withdrawn" | "Flagged" | null;
}

/** Where an application sits on Applied → Selected → Checked in → Checked out → Verified. */
export function applicationLifecycle(status: string, attendanceStatus: string | null): LifecycleState {
  if (status === "REJECTED") return { current: 0, ended: "Not selected" };
  if (status === "WITHDRAWN") return { current: 0, ended: "Withdrawn" };
  if (status === "PENDING") return { current: 0, ended: null };
  switch (attendanceStatus) {
    case "CHECKED_IN":
      return { current: 2, ended: null };
    case "CHECKED_OUT":
      return { current: 3, ended: null };
    case "VERIFIED":
      return { current: 4, ended: null };
    case "FLAGGED_FOR_REVIEW":
      return { current: 3, ended: "Flagged" };
    default:
      return { current: 1, ended: null };
  }
}
