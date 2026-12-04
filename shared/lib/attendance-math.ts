export type AttendanceStatusValue =
  | "NOT_STARTED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "VERIFIED"
  | "FLAGGED_FOR_REVIEW";

export type AttendanceEventTypeValue = "CHECK_IN" | "CHECK_OUT";

export type AttendanceVerificationStatusValue =
  | "PENDING"
  | "VERIFIED"
  | "FLAGGED";

/**
 * Computes verified working hours from authoritative server timestamps.
 * Does NOT assume unpaid breaks unless explicitly passed.
 * Clamped >= 0 and rounded to 2 decimal places.
 */
export function calculateVerifiedHours(
  checkInAt: Date,
  checkOutAt: Date,
  unpaidBreakMinutes = 0
): number {
  const grossHours = (checkOutAt.getTime() - checkInAt.getTime()) / 3_600_000;
  const breakHours = Math.max(0, unpaidBreakMinutes) / 60;
  const netHours = Math.max(0, grossHours - breakHours);
  return Math.round(netHours * 100) / 100;
}

/**
 * Enforces valid attendance state transitions:
 * - CHECK_IN allowed ONLY when currentStatus === "NOT_STARTED" (or null/no record)
 * - CHECK_OUT allowed ONLY when currentStatus === "CHECKED_IN"
 */
export function canTransitionAttendance(
  currentStatus: AttendanceStatusValue | null | undefined,
  eventType: AttendanceEventTypeValue
): boolean {
  const effectiveStatus: AttendanceStatusValue = currentStatus ?? "NOT_STARTED";

  if (eventType === "CHECK_IN") {
    return effectiveStatus === "NOT_STARTED";
  }

  if (eventType === "CHECK_OUT") {
    return effectiveStatus === "CHECKED_IN";
  }

  return false;
}
