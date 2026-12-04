"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type {
  EditableCaptureFields,
  JobCaptureDto,
  ScheduleChangeDetectionResult,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

interface ScheduleDiffCardProps {
  scheduleChange: ScheduleChangeDetectionResult;
  onApplied: (updated: JobCaptureDto, conflicts: ScheduleConflictItem[]) => void;
  onKeepExisting: () => void;
}

export function ScheduleDiffCard({
  scheduleChange,
  onApplied,
  onKeepExisting,
}: ScheduleDiffCardProps) {
  const [isApplying, setIsApplying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (
    !scheduleChange.changeDetected ||
    !scheduleChange.matchedCommitmentId
  ) {
    return null;
  }

  async function handleConfirmUpdate() {
    if (!scheduleChange.matchedCommitmentId) return;
    setErrorMessage(null);
    setIsApplying(true);

    try {
      const updates: EditableCaptureFields = {};
      for (const item of scheduleChange.changedFields) {
        if (item.field === "venue" && item.newValue) {
          updates.venue = item.newValue;
        } else if (item.field === "dressCode" && item.newValue) {
          updates.dressCode = item.newValue;
        } else if (item.field === "reportingInstructions" && item.newValue) {
          updates.reportingInstructions = item.newValue;
        } else if (item.field === "hourlyRate" && item.newValue) {
          const num = Number(item.newValue.replace(/[^\d.]/g, ""));
          if (!Number.isNaN(num)) updates.hourlyRate = num;
        }
      }

      const result = await apiClient<{
        capture: JobCaptureDto;
        conflicts: ScheduleConflictItem[];
      }>("/api/ai/change-detection", {
        method: "POST",
        body: JSON.stringify({
          action: "apply",
          targetCaptureId: scheduleChange.matchedCommitmentId,
          cancelCommitment: scheduleChange.changeType === "CANCELLATION",
          updates,
        }),
      });

      onApplied(result.capture, result.conflicts);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to apply schedule update right now.");
      }
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[20px] border border-[#fde68a] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#fde68a] bg-[#fef3c7] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#b45309]">
          <RefreshCw className="h-4 w-4 shrink-0" />
          <span>
            Schedule Change Detected ({scheduleChange.changeType})
          </span>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-[#b45309]">
          Confidence {Math.round(scheduleChange.confidence * 100)}%
        </span>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        <p className="text-sm text-[#374151]">
          ILMU AI matched this message to one of your existing confirmed
          shifts. Review the Old vs. New changes before updating your calendar.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
          >
            {errorMessage}
          </div>
        )}

        <div className="space-y-2.5">
          {scheduleChange.changedFields.map((change, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#fde68a] bg-[#fef3c7]/60 p-3.5 text-sm"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#b45309]">
                {change.field}
              </p>
              <div className="mt-1.5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="rounded-lg bg-white px-2.5 py-1 text-xs text-[#6b7280] line-through">
                  Old: {change.oldValue ?? "Not set"}
                </span>
                <ArrowRight className="hidden h-3.5 w-3.5 text-[#b45309] sm:inline" />
                <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#111827]">
                  New: {change.newValue ?? "Removed"}
                </span>
              </div>
              {change.evidence && (
                <p className="mt-1.5 text-xs italic text-[#6b7280]">
                  Evidence: &ldquo;{change.evidence}&rdquo;
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            onClick={handleConfirmUpdate}
            disabled={isApplying}
            className="h-11 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            {isApplying ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="mr-2 h-4 w-4" />
            )}
            Confirm Schedule Update
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onKeepExisting}
            disabled={isApplying}
            className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6]"
          >
            Keep Existing
          </Button>
        </div>
      </div>
    </section>
  );
}
