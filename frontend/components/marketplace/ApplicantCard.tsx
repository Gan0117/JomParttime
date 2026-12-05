"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { FileText, IdCard, Loader2, MessageCircle, Star } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog";
import { Textarea } from "@/frontend/components/ui/textarea";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { ConflictBanner } from "@/frontend/components/marketplace/ConflictBanner";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import { canRequestCancellation } from "@/shared/lib/job-rules";
import { isReviewUnlocked } from "@/shared/lib/review-rules";
import type { ApplicantDto, ApplicationCancelRequestDto } from "@/shared/validations/job";

export function ApplicantCard({
  applicant,
  jobClosed,
  onStatusChange,
}: {
  applicant: ApplicantDto;
  jobClosed: boolean;
  onStatusChange?: (applicationId: string, nextStatus: "ACCEPTED" | "REJECTED") => void;
}) {
  const router = useRouter();
  const [localStatus, setLocalStatus] = useState(applicant.status);
  const [cancelReq, setCancelReq] = useState<ApplicationCancelRequestDto | null>(applicant.cancelRequest);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [busy, setBusy] = useState<"ACCEPTED" | "REJECTED" | "CANCEL_DECIDE" | null>(null);
  const { worker } = applicant;
  const shiftStarted = Boolean(applicant.attendanceStatus && applicant.attendanceStatus !== "NOT_STARTED");

  async function decide(status: "ACCEPTED" | "REJECTED", acknowledgeConflict = false) {
    const prevStatus = localStatus;
    setBusy(status);
    setLocalStatus(status);
    onStatusChange?.(applicant.applicationId, status);
    try {
      await apiClient(`/api/applications/${applicant.applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, acknowledgeConflict }),
      });
      toast.success(status === "ACCEPTED" ? `${worker.fullName} accepted.` : `${worker.fullName} not selected.`);
      startTransition(() => router.refresh());
    } catch (error) {
      setLocalStatus(prevStatus);
      onStatusChange?.(applicant.applicationId, prevStatus as "ACCEPTED" | "REJECTED");
      if (error instanceof ApiClientError && error.code === "CONFLICT_UNACKNOWLEDGED") {
        if (window.confirm(`${error.message}\n\nAccept anyway?`)) {
          setBusy(null);
          return decide(status, true);
        }
      } else {
        toast.error(error instanceof ApiClientError ? error.message : "Unable to update application.");
      }
    } finally {
      setBusy(null);
    }
  }

  async function submitCancelRequest() {
    const trimmed = cancelReason.trim();
    if (trimmed.length < 5) {
      toast.error("Please enter at least 5 characters explaining the reason.");
      return;
    }
    setSubmittingCancel(true);
    try {
      const res = await apiClient<{ cancelRequest: ApplicationCancelRequestDto }>(
        `/api/applications/${applicant.applicationId}/cancel-request`,
        { method: "POST", body: JSON.stringify({ reason: trimmed }) }
      );
      setCancelReq(res.cancelRequest);
      setCancelDialogOpen(false);
      setCancelReason("");
      toast.success(`Cancellation request sent to ${worker.fullName}.`);
      startTransition(() => router.refresh());
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to request cancellation.");
    } finally {
      setSubmittingCancel(false);
    }
  }

  async function respondCancelRequest(decision: "APPROVE" | "REJECT") {
    const prevStatus = localStatus;
    const prevReq = cancelReq;
    setBusy("CANCEL_DECIDE");
    if (decision === "APPROVE") {
      setLocalStatus("WITHDRAWN");
    }
    setCancelReq((curr) =>
      curr ? { ...curr, status: decision === "APPROVE" ? "APPROVED" : "REJECTED" } : null
    );
    try {
      await apiClient(`/api/applications/${applicant.applicationId}/cancel-request`, {
        method: "PATCH",
        body: JSON.stringify({ decision }),
      });
      toast.success(
        decision === "APPROVE"
          ? `Cancellation approved for ${worker.fullName}.`
          : `Cancellation declined. ${worker.fullName} remains selected.`
      );
      startTransition(() => router.refresh());
    } catch (error) {
      setLocalStatus(prevStatus);
      setCancelReq(prevReq);
      toast.error(error instanceof ApiClientError ? error.message : "Unable to respond to request.");
    } finally {
      setBusy(null);
    }
  }

  const canAccept = !jobClosed && (localStatus === "PENDING" || localStatus === "REJECTED");
  const canReject = !shiftStarted && localStatus === "PENDING";
  const canMutualCancel = !jobClosed && canRequestCancellation(localStatus, applicant.attendanceStatus, cancelReq?.status);

  return (
    <li className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words font-heading text-base font-semibold text-[#111827]">{worker.fullName}</p>
          {worker.headline ? <p className="break-words text-sm text-[#6b7280]">{worker.headline}</p> : null}
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b7280]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 text-[#d97706]" />
              {worker.averageRating !== null ? `${worker.averageRating.toFixed(1)} (${worker.totalReviews})` : "No reviews yet"}
            </span>
            <span className="tabular-nums">{worker.completedShifts} verified shifts</span>
            <span>Applied {formatMytDate(applicant.appliedAt)}</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusPill status={localStatus} />
          {applicant.attendanceStatus && applicant.attendanceStatus !== "NOT_STARTED" ? (
            <StatusPill status={applicant.attendanceStatus} />
          ) : null}
        </div>
      </div>

      {worker.skills.length || worker.languages.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...worker.skills, ...worker.languages].slice(0, 10).map((tag, index) => (
            <span key={`${tag}-${index}`} className="rounded-md bg-[#f3f4f6] px-2 py-0.5 text-xs font-medium text-[#374151]">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {worker.bio ? <p className="mt-2 line-clamp-2 text-sm text-[#374151]">{worker.bio}</p> : null}

      {applicant.conflicts.length ? (
        <div className="mt-3">
          <ConflictBanner conflicts={applicant.conflicts} title="Worker already has a shift at this time" />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {canAccept ? (
          <button
            type="button"
            onClick={() => decide("ACCEPTED")}
            disabled={busy !== null}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]"
          >
            {busy === "ACCEPTED" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Accept
          </button>
        ) : null}
        {canReject ? (
          <button
            type="button"
            onClick={() => decide("REJECTED")}
            disabled={busy !== null}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] disabled:text-[#9ca3af]"
          >
            {busy === "REJECTED" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Reject
          </button>
        ) : null}
        {canMutualCancel ? (
          <button
            type="button"
            onClick={() => {
              setCancelReason("");
              setCancelDialogOpen(true);
            }}
            disabled={busy !== null}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] disabled:text-[#9ca3af]"
          >
            Request Cancellation
          </button>
        ) : null}
        {applicant.attendanceId && isReviewUnlocked(applicant.attendanceStatus) ? (
          <Link
            href={`/reviews?attendance=${applicant.attendanceId}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#b45309] hover:bg-[#f3f4f6]"
          >
            <Star className="h-4 w-4" />
            Review worker
          </Link>
        ) : null}
        {applicant.whatsappUrl ? (
          <a
            href={applicant.whatsappUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#15803d] hover:bg-[#f3f4f6]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        ) : null}
        {worker.comCardUrl ? (
          <a
            href={worker.comCardUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            <FileText className="h-4 w-4" />
            ComCard
          </a>
        ) : null}
        {worker.passportPath ? (
          <a
            href={worker.passportPath}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#1d4ed8] hover:bg-[#f3f4f6]"
          >
            <IdCard className="h-4 w-4" />
            Passport
          </a>
        ) : null}
      </div>
      {localStatus === "ACCEPTED" && cancelReq?.status === "PENDING" ? (
        <div className="mt-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3 text-xs">
          <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-2.5 py-0.5 font-semibold text-[#b45309]">
            {cancelReq.requestedBy === "EMPLOYER"
              ? "Cancellation Requested (Awaiting Worker Approval)"
              : "Worker Requested Cancellation"}
          </span>
          <p className="mt-1.5 text-[#92400e]">Reason: {cancelReq.reason}</p>
          {cancelReq.requestedBy === "WORKER" ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => respondCancelRequest("APPROVE")}
                className="inline-flex min-h-[38px] items-center rounded-full bg-[#09090b] px-4 text-xs font-semibold text-white hover:bg-[#18181b] disabled:opacity-50"
              >
                Approve Cancellation
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => respondCancelRequest("REJECT")}
                className="inline-flex min-h-[38px] items-center rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] disabled:opacity-50"
              >
                Decline Request
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">Request cancellation</DialogTitle>
            <DialogDescription>
              Accepted shifts require {worker.fullName}&apos;s approval to cancel.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label htmlFor={`emp-cancel-${applicant.applicationId}`} className="mb-1.5 block text-xs font-medium text-[#374151]">
                Reason (5–300 characters)
              </label>
              <Textarea
                id={`emp-cancel-${applicant.applicationId}`}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Explain why you need to cancel this confirmed worker..."
                maxLength={300}
                rows={3}
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <button
                type="button"
                onClick={() => setCancelDialogOpen(false)}
                disabled={submittingCancel}
                className="inline-flex h-10 items-center rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827]"
              >
                Keep Worker
              </button>
              <button
                type="button"
                onClick={submitCancelRequest}
                disabled={submittingCancel || cancelReason.trim().length < 5}
                className="inline-flex h-10 items-center rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submittingCancel ? "Sending..." : "Send Request"}
              </button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </li>
  );
}
