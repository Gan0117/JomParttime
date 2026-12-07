import Link from "next/link";
import { AlertTriangle, Camera, CalendarCheck, Clock, Hourglass, Search, Star } from "lucide-react";
import { EmptyLine, Panel, StatTile } from "@/frontend/components/layout/DashboardParts";
import { PassportCompletionCard } from "@/frontend/components/passport/PassportCompletionCard";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import { ColumnChart } from "@/frontend/components/viz/ColumnChart";
import { LifecycleStepper } from "@/frontend/components/viz/LifecycleStepper";
import { RingGauge } from "@/frontend/components/viz/RingGauge";
import { SegmentBar } from "@/frontend/components/viz/SegmentBar";
import { ShiftTimeline } from "@/frontend/components/viz/ShiftTimeline";
import type { WorkerDashboardDto } from "@/shared/validations/dashboard";

export function WorkerDashboard({ data, fullName }: { data: WorkerDashboardDto; fullName: string }) {
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;
  const { stats, reputation, applicationMix } = data;
  const totalApps = applicationMix.pending + applicationMix.accepted + applicationMix.rejected + applicationMix.withdrawn;
  const hoursTotal = data.monthlyHours.reduce((sum, m) => sum + m.value, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero: identity + three headline rings */}
      <section className="relative overflow-hidden rounded-[20px] border border-[#dbe3f8] bg-[linear-gradient(135deg,#eef2ff_0%,#ffffff_55%,#ffffff_100%)] p-6 text-[#09090b] sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(29,78,216,0.10)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4b5563]">Worker dashboard</p>
            <h1 className="mt-1.5 break-words font-heading text-2xl font-bold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1.5 max-w-md text-sm text-[#4b5563]">
              {stats.confirmedCommitments
                ? `${stats.confirmedCommitments} confirmed shift${stats.confirmedCommitments === 1 ? "" : "s"} ahead. Every verified one grows your Work Passport.`
                : "No shifts booked yet. Find one in the marketplace and start your verified record."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 sm:justify-start sm:gap-8">
            <Link href="/passport" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge value={data.passport.completion.percent / 100} center={`${data.passport.completion.percent}%`} caption="complete" size={96} className="h-20 w-20 sm:h-24 sm:w-24" label={`Passport ${data.passport.completion.percent}% complete`} />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Passport</span>
            </Link>
            <Link href="/reviews" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge
                value={(reputation.averageRating ?? 0) / 5}
                parts={[{ value: (reputation.averageRating ?? 0) / 5, color: "#f59e0b" }]}
                center={reputation.averageRating !== null ? reputation.averageRating.toFixed(1) : "—"}
                caption={`${reputation.totalReviews} review${reputation.totalReviews === 1 ? "" : "s"}`}
                size={96} className="h-20 w-20 sm:h-24 sm:w-24"
                label={`Average rating ${reputation.averageRating ?? "none"} out of 5`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Rating</span>
            </Link>
            <Link href="/applications" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge
                parts={[{ value: totalApps ? applicationMix.accepted / totalApps : 0, color: "#22c55e" }]}
                center={totalApps ? `${Math.round((applicationMix.accepted / totalApps) * 100)}%` : "—"}
                caption="selected"
                size={96} className="h-20 w-20 sm:h-24 sm:w-24"
                label={`${applicationMix.accepted} of ${totalApps} applications selected`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Hit rate</span>
            </Link>
          </div>
        </div>
      </section>

      {data.reminders.length ? (
        <div className="mt-6 space-y-2">
          {data.reminders.map((reminder) => (
            <Link
              key={reminder.applicationId}
              href={`/attendance/${reminder.applicationId}`}
              className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#1d4ed8] bg-[#eff6ff] p-4"
            >
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1d4ed8] text-white">
                <Camera className="h-5 w-5" />
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#eff6ff] bg-[#dc2626] motion-safe:animate-pulse" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#111827]">
                  {reminder.action === "CHECK_IN" ? "Check in" : "Check out"} · {reminder.jobTitle}
                </p>
                <p className="text-[13px] tabular-nums text-[#374151]">
                  {formatMytDate(reminder.startAt)} · {formatMytTimeRange(reminder.startAt, reminder.endAt)} · {reminder.venue}
                </p>
              </div>
              <span className="inline-flex h-10 items-center rounded-full bg-[#1d4ed8] px-4 text-sm font-semibold text-white">Open camera</span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile href="/calendar" label="Confirmed" value={stats.confirmedCommitments.toString()} icon={CalendarCheck} tone="verified" />
        <StatTile href="/applications" label="Pending applications" value={stats.pendingApplications.toString()} icon={Hourglass} tone="pending" />
        <StatTile href="/passport" label="Verified hours" value={stats.verifiedHours.toFixed(1)} icon={Clock} />
        <StatTile href="/reviews" label="Reviews to give" value={stats.reviewsToGive.toString()} icon={Star} tone={stats.reviewsToGive ? "pending" : "neutral"} />
      </div>

      {data.conflicts.length ? (
        <div className="mt-6 rounded-xl border border-[#fecaca] bg-[#fee2e2] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#b91c1c]">
            <AlertTriangle className="h-4 w-4" />
            {data.conflicts.length} upcoming shift{data.conflicts.length === 1 ? " overlaps" : "s overlap"} with another commitment
          </p>
          <Link href="/calendar" className="mt-1 inline-flex text-sm font-semibold text-[#b91c1c] hover:underline">
            Review in calendar
          </Link>
        </div>
      ) : null}

      <div className="mt-6">
        <Panel title="Next 14 days" href="/calendar" linkLabel="Full calendar">
          <ShiftTimeline
            startIso={data.timelineStart}
            nowIso={data.generatedAt}
            items={data.timeline.map((item) => ({ ...item, href: item.href ?? undefined }))}
          />
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel title="Verified hours · last 6 months" href="/passport" linkLabel="Passport">
            <p className="-mt-1 mb-4 text-[13px] text-[#6b7280]">
              <span className="font-heading text-xl font-bold tabular-nums text-[#09090b]">{hoursTotal.toFixed(1)}</span> hours,
              counted only after the PIC verifies your attendance.
            </p>
            <ColumnChart
              ariaLabel="Verified hours per month"
              data={data.monthlyHours.map((m) => ({
                key: m.key,
                label: m.label,
                value: m.value,
                detail: `${m.count} verified shift${m.count === 1 ? "" : "s"}`,
              }))}
              unit="h"
            />
          </Panel>

          <Panel title="Application journeys" href="/applications">
            {[...data.pendingApplications, ...data.recentUpdates].length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {[...data.pendingApplications, ...data.recentUpdates].slice(0, 6).map((app) => (
                  <li key={app.applicationId} className="grid gap-3 py-3 sm:grid-cols-[1fr_220px] sm:items-center">
                    <Link href={`/marketplace/${app.jobId}`} className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111827] hover:underline">{app.jobTitle}</p>
                      <p className="text-[13px] tabular-nums text-[#6b7280]">
                        {app.companyName} · {formatMytDate(app.startAt)}
                      </p>
                    </Link>
                    <LifecycleStepper status={app.status} attendanceStatus={app.attendanceStatus} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>Apply to a shift to see its journey from applied to verified.</EmptyLine>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <section className="rounded-[20px] border border-[#e5e7eb] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Application mix</p>
            <p className="mt-1 font-heading text-xl font-bold tabular-nums text-[#09090b]">{totalApps} total</p>
            <div className="mt-3">
              <SegmentBar
                ariaLabel="Applications by status"
                segments={[
                  { label: "Selected", count: applicationMix.accepted, tone: "verified" },
                  { label: "Pending", count: applicationMix.pending, tone: "pending" },
                  { label: "Not selected", count: applicationMix.rejected, tone: "neutral" },
                  { label: "Withdrawn", count: applicationMix.withdrawn, tone: "ink" },
                ]}
              />
            </div>
          </section>
          <PassportCompletionCard completion={data.passport.completion} compact />
          <Panel title="Upcoming">
            {data.upcomingShifts.length ? (
              <ul className="space-y-2.5">
                {data.upcomingShifts.slice(0, 3).map((event) => (
                  <li key={event.id} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#111827]">{event.title}</p>
                      <p className="text-[12px] tabular-nums text-[#6b7280]">{formatMytDate(event.startAt)}</p>
                    </div>
                    <StatusPill
                      status={event.status === "CONFLICTED" ? "FLAGGED_FOR_REVIEW" : "ACCEPTED"}
                      label={event.status === "CONFLICTED" ? "Conflict" : event.source === "MARKETPLACE" ? "Confirmed" : "External"}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>Nothing booked.</EmptyLine>
            )}
          </Panel>
          <Link href="/marketplace" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1d4ed8] text-sm font-semibold text-white transition-colors hover:bg-[#1e40af]">
            <Search className="h-4 w-4" />
            Find shifts
          </Link>
        </aside>
      </div>
    </main>
  );
}
