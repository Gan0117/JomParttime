"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog";
import { Textarea } from "@/frontend/components/ui/textarea";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { EndorsementTagPicker } from "@/frontend/components/reviews/EndorsementTagPicker";
import { StarRating } from "@/frontend/components/reviews/StarRating";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import { allowedTagsFor } from "@/shared/lib/review-rules";
import type { ReviewTaskDto } from "@/shared/validations/review";

export function ReviewModal({
  task,
  open,
  onOpenChange,
}: {
  task: ReviewTaskDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setRating(0);
    setTags([]);
    setComment("");
  }

  async function submit() {
    if (!task || !rating) return;
    setSubmitting(true);
    try {
      await apiClient("/api/reviews", {
        method: "POST",
        body: JSON.stringify({
          attendanceId: task.attendanceId,
          direction: task.direction,
          rating,
          tags,
          comment,
        }),
      });
      toast.success("Review submitted. Thank you!");
      reset();
            onOpenChange(false);
      startTransition(() => router.refresh());
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to submit review.");
    } finally {
      setSubmitting(false);
    }
  }

  const isWorker = task?.direction === "WORKER_TO_EMPLOYER";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] sm:max-w-lg">
        {task ? (
          <>
            <DialogHeader>
              <DialogTitle className="font-heading text-xl">
                Review {task.counterpartName}
              </DialogTitle>
              <DialogDescription>
                {task.jobTitle} · {formatMytDate(task.shiftStartAt)}.{" "}
                {isWorker ? "How was this employer / PIC?" : "How did this worker do?"} One review per shift; it
                can&apos;t be edited later.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <div>
                <p className="mb-1 text-sm font-semibold text-[#111827]">Rating *</p>
                <StarRating value={rating} onChange={setRating} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-[#111827]">Endorsements</p>
                <EndorsementTagPicker options={allowedTagsFor(task.direction)} selected={tags} onChange={setTags} />
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#111827]">Comment (optional)</span>
                <Textarea
                  rows={3}
                  maxLength={500}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder={isWorker ? "e.g. Clear briefing and paid on time." : "e.g. Punctual and great with guests."}
                  className="rounded-xl border-[#e5e7eb] shadow-none"
                />
                <span className="mt-1 block text-right text-xs tabular-nums text-[#9ca3af]">{comment.length}/500</span>
              </label>
              <button
                type="button"
                onClick={submit}
                disabled={!rating || submitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#09090b] text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Submit Review
              </button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
