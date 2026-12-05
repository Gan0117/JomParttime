"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/frontend/components/ui/button";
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
import type { ReviewDto } from "@/shared/validations/review";

export function ReportReviewDialog({
  review,
  open,
  onOpenChange,
  onReported,
}: {
  review: ReviewDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReported: (updated: ReviewDto) => void;
}) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!review) return;

    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      toast.error("Please enter at least 5 characters explaining the issue.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiClient<{ review: ReviewDto }>(`/api/reviews/${review.id}/report`, {
        method: "POST",
        body: JSON.stringify({ reason: trimmed }),
      });
      toast.success("Report submitted. A moderator will review it.");
      setReason("");
      onReported(data.review);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to submit report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-lg">
            <Flag className="h-4 w-4 text-[#b45309]" />
            Report review
          </DialogTitle>
          <DialogDescription>
            Reporting flags this review for human moderation. It stays visible until a moderator reviews your report.
          </DialogDescription>
        </DialogHeader>

        {review ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-3 text-xs text-[#374151]">
              <p className="font-semibold text-[#111827]">{review.jobTitle}</p>
              <p className="mt-0.5 text-[#6b7280]">{review.counterpartName}</p>
              {review.comment ? <p className="mt-1.5 italic">“{review.comment}”</p> : null}
            </div>

            <div>
              <label htmlFor="report-reason" className="mb-1.5 block text-xs font-medium text-[#374151]">
                Why are you reporting this review? (5–300 characters)
              </label>
              <Textarea
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Contains inaccurate shift details or inappropriate language."
                maxLength={300}
                rows={3}
                required
              />
              <p className="mt-1 text-right text-[11px] tabular-nums text-[#9ca3af]">
                {reason.trim().length}/300
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full bg-[#09090b] text-white hover:bg-[#18181b]"
                disabled={submitting || reason.trim().length < 5}
              >
                {submitting ? "Submitting..." : "Submit Report"}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
