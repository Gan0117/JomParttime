"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { Flag, Lock, MessageSquareText, Star } from "lucide-react";
import { ModerationQueuePanel } from "@/frontend/components/reviews/ModerationQueuePanel";
import { ReportReviewDialog } from "@/frontend/components/reviews/ReportReviewDialog";
import { ReviewCard } from "@/frontend/components/reviews/ReviewCard";
import { ReviewModal } from "@/frontend/components/reviews/ReviewModal";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { HBarList } from "@/frontend/components/viz/HBarList";
import { RingGauge } from "@/frontend/components/viz/RingGauge";
import { countEndorsements } from "@/shared/lib/review-rules";
import { ratingDistribution } from "@/shared/lib/viz-math";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import type { ReviewDto, ReviewInboxDto, ReviewTaskDto } from "@/shared/validations/review";

type Tab = "todo" | "given" | "received" | "moderation";

export function ReviewsWorkspace({
  inbox,
  role,
  initialAttendanceId,
}: {
  inbox: ReviewInboxDto;
  role: "WORKER" | "EMPLOYER";
  initialAttendanceId?: string;
}) {
  const router = useRouter();
  const initialTask = initialAttendanceId
    ? inbox.tasks.find((task) => task.attendanceId === initialAttendanceId && task.eligible) ?? null
    : null;
  const [tab, setTab] = useState<Tab>("todo");
  const [active, setActive] = useState<ReviewTaskDto | null>(initialTask);
  const [receivedList, setReceivedList] = useState<ReviewDto[]>(inbox.received);
  const [reportingReview, setReportingReview] = useState<ReviewDto | null>(null);

  const todo = inbox.tasks.filter((task) => !task.myReview);
  const topTags = countEndorsements(receivedList.map((r) => r.tags)).slice(0, 4);
  const given = inbox.tasks.filter((task) => task.myReview);
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "todo", label: "To review", count: inbox.summary.toReview },
    { key: "given", label: "Given", count: inbox.summary.given },
    { key: "received", label: "Received", count: receivedList.length },
    ...(inbox.isModerator ? [{ key: "moderation" as const, label: "Moderation" }] : []),
  ];

  return (
    <div>
      <section className="grid gap-4 rounded-[20px] border border-[#e5e7eb] p-5 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
        <div className="flex items-center gap-4">
          <RingGauge
            parts={[{ value: (inbox.summary.averageReceived ?? 0) / 5, color: "#f59e0b" }]}
            center={inbox.summary.averageReceived !== null ? inbox.summary.averageReceived.toFixed(1) : "—"}
            caption="received"
            size={96}
            label={`Average rating received ${inbox.summary.averageReceived ?? "none yet"} out of 5`}
          />
          <dl className="space-y-1.5 text-[13px]">
            {[
              ["To review", inbox.summary.toReview],
              ["Given", inbox.summary.given],
              ["Received", inbox.summary.received],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline gap-2">
                <dd className="w-6 text-right font-heading text-base font-bold tabular-nums text-[#09090b]">{value}</dd>
                <dt className="text-[#6b7280]">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">Rating breakdown</p>
          <HBarList
            ariaLabel="Ratings received by star"
            rows={ratingDistribution(inbox.received.map((r) => r.rating)).map((row) => ({ label: `${row.stars} ★`, value: row.count }))}
          />
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Top endorsements</p>
          {topTags.length ? (
            <HBarList ariaLabel="Most frequent endorsements received" rows={topTags.map((t) => ({ label: t.tag, value: t.count, display: `×${t.count}` }))} />
          ) : (
            <p className="text-[13px] text-[#6b7280]">Endorsement tags you receive will rank here.</p>
          )}
        </div>
      </section>

      <div role="tablist" className="mt-6 flex flex-wrap gap-1.5">
        {tabs.map((item) => (
          <button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium ${
              tab === item.key ? "bg-[#09090b] text-white" : "border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6]"
            }`}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className={`tabular-nums ${tab === item.key ? "text-[#d4d4d8]" : "text-[#6b7280]"}`}>{item.count}</span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "todo" ? (
          todo.length ? (
            <ul className="space-y-3">
              {todo.map((task) => (
                <li key={task.attendanceId} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e5e7eb] p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-base font-semibold text-[#111827]">{task.counterpartName}</p>
                    <p className="text-sm text-[#374151]">{task.jobTitle}</p>
                    <p className="text-[13px] tabular-nums text-[#6b7280]">
                      {formatMytDate(task.shiftStartAt)} · {formatMytTimeRange(task.shiftStartAt, task.shiftEndAt)}
                    </p>
                  </div>
                  <StatusPill status={task.attendanceStatus} />
                  {task.eligible ? (
                    <button
                      type="button"
                      onClick={() => setActive(task)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white"
                    >
                      <Star className="h-4 w-4" />
                      Write review
                    </button>
                  ) : (
                    <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#f3f4f6] px-4 text-sm font-medium text-[#9ca3af]">
                      <Lock className="h-4 w-4" />
                      {task.attendanceStatus === "FLAGGED_FOR_REVIEW" ? "Locked while flagged" : "Unlocks after check-out"}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              text={
                role === "WORKER"
                  ? "Nothing to review. After you check out of a shift, you can review the employer here."
                  : "Nothing to review. Once a worker checks out, you can review them here."
              }
            />
          )
        ) : null}

        {tab === "given" ? (
          given.length ? (
            <div className="space-y-3">
              {given.map((task) => (task.myReview ? <ReviewCard key={task.attendanceId} review={{ ...task.myReview, counterpartName: task.counterpartName }} /> : null))}
            </div>
          ) : (
            <EmptyState text="You haven't submitted any reviews yet." />
          )
        ) : null}

        {tab === "received" ? (
          receivedList.length ? (
            <div className="space-y-3">
              {receivedList.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  actionSlot={
                    review.moderationStatus === "PENDING" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-1 text-[11px] font-semibold text-[#b45309]">
                        <Flag className="h-3 w-3" />
                        Reported
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReportingReview(review)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
                      >
                        <Flag className="h-3 w-3" />
                        Report
                      </button>
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState text="No reviews received yet." />
          )
        ) : null}

        {tab === "moderation" && inbox.isModerator ? (
          <ModerationQueuePanel onResolved={() => startTransition(() => router.refresh())} />
        ) : null}
      </div>

      <ReviewModal task={active} open={active !== null} onOpenChange={(open) => !open && setActive(null)} />
      <ReportReviewDialog
        review={reportingReview}
        open={reportingReview !== null}
        onOpenChange={(open) => !open && setReportingReview(null)}
        onReported={(updated) => {
          setReceivedList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
          startTransition(() => router.refresh());
        }}
      />
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-[20px] border border-[#e5e7eb] p-10 text-center">
      <MessageSquareText className="mx-auto h-8 w-8 text-[#9ca3af]" />
      <p className="mt-3 text-sm text-[#6b7280]">{text}</p>
    </div>
  );
}
