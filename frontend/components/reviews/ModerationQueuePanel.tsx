"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { StarRating } from "@/frontend/components/reviews/StarRating";
import { Input } from "@/frontend/components/ui/input";
import { Skeleton } from "@/frontend/components/ui/skeleton";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import type { ModerationReviewItemDto } from "@/shared/validations/review";

export function ModerationQueuePanel({ onResolved }: { onResolved?: () => void }) {
  const [items, setItems] = useState<ModerationReviewItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient<{ items: ModerationReviewItemDto[] }>("/api/reviews/moderation")
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(error instanceof ApiClientError ? error.message : "Unable to load moderation queue.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function decide(reviewId: string, decision: "UPHELD" | "REMOVED") {
    setBusyId(reviewId);
    try {
      await apiClient(`/api/reviews/${reviewId}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({
          decision,
          note: notes[reviewId]?.trim() || undefined,
        }),
      });
      setItems((prev) => prev.filter((item) => item.id !== reviewId));
      toast.success(
        decision === "REMOVED"
          ? "Review removed from public view."
          : "Review upheld and kept public."
      );
      onResolved?.();
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to moderate review.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-[20px] border border-[#e5e7eb] p-10 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-[#9ca3af]" />
        <p className="mt-3 text-sm text-[#6b7280]">No reported reviews waiting for moderation.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const busy = busyId === item.id;
        return (
          <article key={item.id} className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StarRating value={item.rating} size="sm" />
                  <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-semibold text-[#b45309]">
                    Reported · Pending Review
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#111827]">{item.jobTitle}</p>
                <p className="text-xs text-[#6b7280]">
                  By <span className="font-medium text-[#374151]">{item.authorName}</span> about{" "}
                  <span className="font-medium text-[#374151]">{item.targetName}</span> ·{" "}
                  {formatMytDate(item.shiftDate)}
                </p>
              </div>
              <p className="text-[11px] text-[#9ca3af]">
                Reported {formatMytDate(item.reportedAt)}
              </p>
            </div>

            {item.comment ? (
              <p className="mt-3 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-3 text-sm text-[#374151]">
                “{item.comment}”
              </p>
            ) : null}

            <div className="mt-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#b45309]">
                Report reason
              </p>
              <p className="mt-1 text-sm text-[#92400e]">{item.reportReason}</p>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={notes[item.id] ?? ""}
                onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                placeholder="Optional moderation note..."
                maxLength={300}
                className="h-10 flex-1"
                disabled={busy}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => decide(item.id, "UPHELD")}
                  disabled={busy}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#15803d]" />
                  Uphold
                </button>
                <button
                  type="button"
                  onClick={() => decide(item.id, "REMOVED")}
                  disabled={busy}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#dc2626] px-4 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove from Public
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
