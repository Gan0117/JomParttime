"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { WatermarkPreview } from "@/frontend/components/attendance/WatermarkPreview";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type { PicAttendanceItemDto } from "@/shared/validations/attendance";

interface PicVerifyCardProps {
  item: PicAttendanceItemDto;
}

export function PicVerifyCard({ item: initialItem }: PicVerifyCardProps) {
  const [item, setItem] = useState<PicAttendanceItemDto>(initialItem);
  const [note, setNote] = useState(initialItem.verificationNote ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleDecision(action: "verify" | "flag") {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await apiClient<{
        attendanceId: string;
        status: PicAttendanceItemDto["status"];
        verificationStatus: PicAttendanceItemDto["verificationStatus"];
        verifiedAt: string | null;
        verificationNote: string | null;
      }>(`/api/attendance/${item.id}/${action}`, {
        method: "PATCH",
        body: JSON.stringify({ note: note.trim() || undefined }),
      });

      setItem((prev) => ({
        ...prev,
        status: result.status,
        verificationStatus: result.verificationStatus,
        verifiedAt: result.verifiedAt,
        verificationNote: result.verificationNote,
      }));
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to update verification status right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f1f4] pb-4">
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-heading text-lg font-semibold text-[#09090b]">
            {item.workerName}
          </h2>
          {item.workerHeadline && (
            <p className="text-xs text-[#6b7280]">{item.workerHeadline}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {item.verifiedHours !== null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f4f6] px-3 py-1 font-mono text-xs font-semibold text-[#111827] tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#1d4ed8]" />
              {item.verifiedHours.toFixed(2)} hrs
            </span>
          )}

          <span
            className={
              item.status === "VERIFIED"
                ? "inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]"
                : item.status === "FLAGGED_FOR_REVIEW"
                  ? "inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-xs font-medium text-[#b91c1c]"
                  : "inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]"
            }
          >
            {item.status}
          </span>
        </div>
      </div>

      {!item.id ? (
        <p className="mt-4 text-sm text-[#6b7280]">
          Worker has not checked in yet.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WatermarkPreview
              eventLabel="CHECK-IN"
              imageUrl={item.checkInSignedUrl}
              serverTimestampIso={item.checkInAt}
              venue={item.checkInVenue ?? item.venue}
              latitude={item.checkInLatitude}
              longitude={item.checkInLongitude}
              imageHash={item.checkInImageHash}
            />

            <WatermarkPreview
              eventLabel="CHECK-OUT"
              imageUrl={item.checkOutSignedUrl}
              serverTimestampIso={item.checkOutAt}
              venue={item.checkOutVenue ?? item.venue}
              latitude={item.checkOutLatitude}
              longitude={item.checkOutLongitude}
              imageHash={item.checkOutImageHash}
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-5 space-y-3 border-t border-[#f0f1f4] pt-4">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional PIC verification or review note..."
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleDecision("verify")}
                className="h-11 rounded-full bg-[#16a34a] px-5 text-sm font-semibold text-white hover:bg-[#15803d]"
              >
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Verify Attendance
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleDecision("flag")}
                className="h-11 rounded-full border-[#fecaca] bg-white px-5 text-sm font-semibold text-[#b91c1c] hover:bg-[#fee2e2] hover:text-[#b91c1c]"
              >
                <AlertTriangle className="mr-2 h-4 w-4" />
                Flag for Review
              </Button>
            </div>
          </div>
        </>
      )}
    </article>
  );
}
