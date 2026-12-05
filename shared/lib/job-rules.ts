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
 * Workers may withdraw only a PENDING application directly.
 * ACCEPTED shifts require a mutual cancellation request (never penalised).
 */
export function canWorkerWithdraw(
  status: ApplicationStatusValue,
  attendanceStatus: string | null | undefined
): boolean {
  void attendanceStatus;
  return status === "PENDING";
}

/** Employers decide on PENDING applications, or accept a previously REJECTED one. ACCEPTED shifts require mutual cancellation. */
export function canEmployerDecide(
  current: ApplicationStatusValue,
  next: "ACCEPTED" | "REJECTED",
  attendanceStatus: string | null | undefined
): boolean {
  void attendanceStatus;
  if (current === next || current === "WITHDRAWN") return false;
  if (current === "ACCEPTED" && next === "REJECTED") return false;
  return true;
}

export type CancelRequestStatusValue = "PENDING" | "APPROVED" | "REJECTED";

/** Both Worker and Employer may request cancellation of an ACCEPTED shift before check-in. */
export function canRequestCancellation(
  status: ApplicationStatusValue,
  attendanceStatus: string | null | undefined,
  cancelRequestStatus: string | null | undefined
): boolean {
  if (status !== "ACCEPTED") return false;
  if (attendanceStatus && attendanceStatus !== "NOT_STARTED") return false;
  return cancelRequestStatus !== "PENDING";
}

/** Strict counterparty check: only the OTHER role may approve or decline a PENDING cancel request. */
export function canRespondToCancelRequest(
  callerRole: "WORKER" | "EMPLOYER",
  cancelRequestedBy: "WORKER" | "EMPLOYER" | null | undefined,
  cancelRequestStatus: string | null | undefined
): boolean {
  if (cancelRequestStatus !== "PENDING" || !cancelRequestedBy) return false;
  return callerRole !== cancelRequestedBy;
}

export function resolveCancellationDecision(
  cancelRequestedBy: "WORKER" | "EMPLOYER",
  decision: "APPROVE" | "REJECT"
): {
  cancelRequestStatus: "APPROVED" | "REJECTED";
  nextApplicationStatus: "ACCEPTED" | "WITHDRAWN" | "REJECTED";
} {
  if (decision === "REJECT") {
    return { cancelRequestStatus: "REJECTED", nextApplicationStatus: "ACCEPTED" };
  }
  return {
    cancelRequestStatus: "APPROVED",
    nextApplicationStatus: cancelRequestedBy === "WORKER" ? "WITHDRAWN" : "REJECTED",
  };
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
