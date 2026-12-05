"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { Briefcase, Camera, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange, formatPay } from "@/frontend/components/marketplace/format";
import { isReviewUnlocked } from "@/shared/lib/review-rules";
import { LifecycleStepper } from "@/frontend/components/viz/LifecycleStepper";
import { SegmentBar } from "@/frontend/components/viz/SegmentBar";
import type { WorkerApplicationDto } from "@/shared/validations/job";

const TABS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "REJECTED", label: "Not selected" },
  { key: "WITHDRAWN", label: "Withdrawn" },
] as const;

export function ApplicationsList({ applications }: { applications: WorkerApplicationDto[] }) {
  const router = useRouter();
  const [localApps, setLocalApps] = useState(applications);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = tab === "ALL" ? localApps : localApps.filter((app) => app.status === tab);

  async function withdraw(id: string) {
    if (!window.confirm("Withdraw this application? The employer will see it as withdrawn.")) return;
    const prevApps = localApps;
    setBusyId(id);
    setLocalApps((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status: "WITHDRAWN", canWithdraw: false } : app))
    );
    try {
      await apiClient(`/api/applications/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "WITHDRAWN" }),
      });
      toast.success("Application withdrawn.");
      startTransition(() => router.refresh());
    } catch (error) {
      setLocalApps(prevApps);
      toast.error(error instanceof ApiClientError ? error.message : "Unable to withdraw right now.");
    } finally {
      setBusyId(null);
    }
  }

  const countOf = (status: string) => localApps.filter((app) => app.status === status).length;

  return (
    <div>
      {localApps.length ? (
        <section className="mb-5 rounded-2xl border border-[#e5e7eb] p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Your applications at a glance</p>
            <p className="text-[13px] text-[#6b7280]">
              <span className="font-heading text-lg font-bold tabular-nums text-[#09090b]">
                {localApps.length ? Math.round((countOf("ACCEPTED") / localApps.length) * 100) : 0}%
              </span>{" "}
              selected
            </p>
          </div>
          <SegmentBar
            ariaLabel="Applications by status"
            segments={[
              { label: "Selected", count: countOf("ACCEPTED"), tone: "verified" },
              { label: "Pending", count: countOf("PENDING"), tone: "pending" },
              { label: "Not selected", count: countOf("REJECTED"), tone: "neutral" },
              { label: "Withdrawn", count: countOf("WITHDRAWN"), tone: "ink" },
            ]}
          />
        </section>
      ) : null}
      <div role="tablist" className="flex flex-wrap gap-1.5 pb-1">
        {TABS.map((item) => {
          const count =
            item.key === "ALL" ? localApps.length : localApps.filter((app) => app.status === item.key).length;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium ${
                active ? "bg-[#09090b] text-white" : "border border-[#e5e7eb] bg-white text-[#374151] hover:bg-[#f3f4f6]"
              }`}
            >
              {item.label}
              <span className={`tabular-nums ${active ? "text-[#d4d4d8]" : "text-[#6b7280]"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-[20px] border border-[#e5e7eb] p-10 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-[#9ca3af]" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">No applications here yet</h2>
          <p className="mt-1 text-sm text-[#6b7280]">Find a shift that fits your schedule.</p>
          <Link
            href="/marketplace"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white"
          >
            Browse Jobs
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((app) => (
            <li key={app.id} className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/marketplace/${app.job.id}`}
                    className="break-words font-heading text-base font-semibold text-[#111827] hover:text-[#1d4ed8]"
                  >
                    {app.job.title}
                  </Link>
                  <p className="break-words text-sm text-[#6b7280]">{app.job.companyName}</p>
                  <p className="mt-1.5 text-[13px] tabular-nums text-[#374151]">
                    {formatMytDate(app.job.startAt)} · {formatMytTimeRange(app.job.startAt, app.job.endAt)} ·{" "}
                    {formatPay(app.job.hourlyRate, app.job.totalPayment)}
                  </p>
                  <p className="break-words text-[13px] text-[#6b7280]">{app.job.venue}</p>
                </div>
                <StatusPill status={app.status} />
              </div>
              <div className="mt-3 max-w-md">
                <LifecycleStepper status={app.status} attendanceStatus={app.attendanceStatus} showLabels />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {app.status === "ACCEPTED" && (!app.attendanceStatus || ["NOT_STARTED", "CHECKED_IN"].includes(app.attendanceStatus)) ? (
                  <Link
                    href={`/attendance/${app.id}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white"
                  >
                    <Camera className="h-4 w-4" />
                    Check-In / Out
                  </Link>
                ) : null}
                {app.attendanceId && isReviewUnlocked(app.attendanceStatus) ? (
                  <Link
                    href={`/reviews?attendance=${app.attendanceId}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#b45309] hover:bg-[#f3f4f6]"
                  >
                    <Star className="h-4 w-4" />
                    Review employer
                  </Link>
                ) : null}
                {app.canWithdraw ? (
                  <button
                    type="button"
                    onClick={() => withdraw(app.id)}
                    disabled={busyId === app.id}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] disabled:text-[#9ca3af]"
                  >
                    {busyId === app.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Withdraw
                  </button>
                ) : null}
                <span className="ml-auto text-xs text-[#6b7280]">Applied {formatMytDate(app.appliedAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
