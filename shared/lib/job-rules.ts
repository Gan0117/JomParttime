/**
 * Pure marketplace rules (P2-T2). No I/O — safe for tests, backend and frontend.
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

export type JobStatusValue = "DRAFT" | "OPEN" | "CLOSED" | "CANCELLED";
export type ApplicationStatusValue = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

/** Allowed employer-driven job status transitions. CANCELLED is terminal. */
const JOB_STATUS_TRANSITIONS: Record<JobStatusValue, JobStatusValue[]> = {
  DRAFT: ["OPEN", "CANCELLED"],
  OPEN: ["CLOSED", "CANCELLED"],
  CLOSED: ["OPEN", "CANCELLED"],
  CANCELLED: [],
};

export function canTransitionJobStatus(from: JobStatusValue, to: JobStatusValue): boolean {
  return JOB_STATUS_TRANSITIONS[from].includes(to);
}

export type ApplyBlockReason = "JOB_NOT_OPEN" | "JOB_STARTED";

/** FR-03 / §21: closed jobs (or shifts already started) cannot receive applications. */
export function getApplyBlockReason(
  job: { status: JobStatusValue; startAt: Date },
  now: Date = new Date()
): ApplyBlockReason | null {
  if (job.status !== "OPEN") return "JOB_NOT_OPEN";
  if (job.startAt.getTime() <= now.getTime()) return "JOB_STARTED";
  return null;
}

/**
 * Workers may withdraw a PENDING application, or an ACCEPTED one before any
 * attendance evidence exists. Never penalised (no automated FFK logic).
 */
export function canWorkerWithdraw(
  status: ApplicationStatusValue,
  attendanceStatus: string | null | undefined
): boolean {
  if (status === "PENDING") return true;
  if (status === "ACCEPTED") return !attendanceStatus || attendanceStatus === "NOT_STARTED";
  return false;
}

/** Employers decide only on PENDING applications, or reverse their own decision before the shift. */
export function canEmployerDecide(
  current: ApplicationStatusValue,
  next: "ACCEPTED" | "REJECTED",
  attendanceStatus: string | null | undefined
): boolean {
  if (current === next || current === "WITHDRAWN") return false;
  if (current === "ACCEPTED" && next === "REJECTED") {
    return !attendanceStatus || attendanceStatus === "NOT_STARTED";
  }
  return true;
}

/**
 * Normalises a Malaysian phone number to wa.me digits (country code 60).
 * Returns null when the input cannot be a valid phone number.
 */
export function normalizeMalaysianPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `60${digits.slice(1)}`;
  else if (digits.startsWith("1") && digits.length >= 9 && digits.length <= 10) digits = `60${digits}`;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function buildWhatsAppUrl(phone: string | null | undefined, text: string): string | null {
  const digits = normalizeMalaysianPhone(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** [start, end) of a calendar day in Asia/Kuala_Lumpur for a YYYY-MM-DD string. */
export function getMytDayRange(date: string): { start: Date; end: Date } {
  const start = new Date(`${date}T00:00:00+08:00`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}
