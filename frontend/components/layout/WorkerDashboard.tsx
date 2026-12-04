import Link from "next/link";
import { AlertTriangle, Camera, CalendarCheck, Clock, Hourglass, Search, Star } from "lucide-react";
import { DashboardHeading, EmptyLine, Panel, StatTile } from "@/frontend/components/layout/DashboardParts";
import { PassportCompletionCard } from "@/frontend/components/passport/PassportCompletionCard";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import type { WorkerDashboardDto } from "@/shared/validations/dashboard";

export function WorkerDashboard({ data, fullName }: { data: WorkerDashboardDto; fullName: string }) {
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;
  const { stats } = data;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DashboardHeading
        eyebrow="Worker dashboard"
        title={`Welcome back, ${firstName}`}
        subtitle="Your shifts, applications and verified record in one place."
      />

      {data.reminders.length ? (
        <div className="mb-6 space-y-2">
          {data.reminders.map((reminder) => (
            <Link
              key={reminder.applicationId}
              href={`/attendance/${reminder.applicationId}`}
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#09090b] p-4 text-white"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10">
                <Camera className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {reminder.action === "CHECK_IN" ? "Check in" : "Check out"} · {reminder.jobTitle}
                </p>
                <p className="text-[13px] tabular-nums text-white/60">
                  {formatMytDate(reminder.startAt)} · {formatMytTimeRange(reminder.startAt, reminder.endAt)} · {reminder.venue}
                </p>
              </div>
              <span className="inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#09090b]">
                Open camera
              </span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Confirmed" value={stats.confirmedCommitments.toString()} icon={CalendarCheck} tone="verified" />
        <StatTile label="Pending applications" value={stats.pendingApplications.toString()} icon={Hourglass} tone="pending" />
        <StatTile label="Verified hours" value={stats.verifiedHours.toFixed(1)} icon={Clock} />
        <StatTile label="Reviews to give" value={stats.reviewsToGive.toString()} icon={Star} tone={stats.reviewsToGive ? "pending" : "neutral"} />
      </div>

      {data.conflicts.length ? (
        <div className="mt-6 rounded-xl border border-[#fecaca] bg-[#fee2e2] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#b91c1c]">
            <AlertTriangle className="h-4 w-4" />
            {data.conflicts.length} upcoming shift{data.conflicts.length === 1 ? " overlaps" : "s overlap"} with another commitment
          </p>
          <ul className="mt-2 space-y-1 text-[13px] text-[#7f1d1d]">
            {data.conflicts.slice(0, 3).map((event) => (
              <li key={event.id}>
                {event.title} · {formatMytDate(event.startAt)} {formatMytTimeRange(event.startAt, event.endAt)}
              </li>
            ))}
          </ul>
          <Link href="/calendar" className="mt-2 inline-flex text-sm font-semibold text-[#b91c1c] hover:underline">
            Review in calendar
          </Link>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Upcoming shifts" href="/calendar" linkLabel="Calendar">
            {data.upcomingShifts.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.upcomingShifts.map((event) => (
                  <li key={event.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111827]">{event.title}</p>
                      <p className="text-[13px] tabular-nums text-[#6b7280]">
                        {formatMytDate(event.startAt)} · {formatMytTimeRange(event.startAt, event.endAt)}
                        {event.venue ? ` · ${event.venue}` : ""}
                      </p>
                    </div>
                    <StatusPill
                      status={event.status === "CONFLICTED" ? "FLAGGED_FOR_REVIEW" : "ACCEPTED"}
                      label={event.status === "CONFLICTED" ? "Conflict" : event.source === "MARKETPLACE" ? "Confirmed" : "External"}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>No upcoming shifts yet. Apply in the marketplace or capture one with the bot.</EmptyLine>
            )}
          </Panel>

          <Panel title="Pending applications" href="/applications">
            {data.pendingApplications.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.pendingApplications.map((app) => (
                  <li key={app.applicationId} className="flex items-center gap-3 py-3">
                    <Link href={`/marketplace/${app.jobId}`} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111827] hover:underline">{app.jobTitle}</p>
                      <p className="text-[13px] tabular-nums text-[#6b7280]">
                        {app.companyName} · {formatMytDate(app.startAt)}
                      </p>
                    </Link>
                    <StatusPill status={app.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>No pending applications.</EmptyLine>
            )}
          </Panel>

          <Panel title="Recent updates" href="/applications">
            {data.recentUpdates.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.recentUpdates.map((app) => (
                  <li key={app.applicationId} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111827]">{app.jobTitle}</p>
                      <p className="text-[13px] text-[#6b7280]">
                        {app.companyName} · updated {formatMytDate(app.updatedAt)}
                      </p>
                    </div>
                    <StatusPill status={app.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>Employer decisions on your applications will appear here.</EmptyLine>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <PassportCompletionCard completion={data.passport.completion} compact />
          <Link
            href="/passport"
            className="flex items-center justify-between rounded-[20px] bg-[#09090b] p-5 text-white"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Work Passport</p>
              <p className="mt-1 font-heading text-lg font-semibold">
                {stats.completedShifts} verified shift{stats.completedShifts === 1 ? "" : "s"}
              </p>
              <p className="text-[13px] text-white/60">{data.passport.isPublic ? "Public · shareable" : "Private"}</p>
            </div>
            <span className="text-sm font-semibold text-[#a5b4fc]">Open</span>
          </Link>
          <Link
            href="/marketplace"
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1d4ed8] text-sm font-semibold text-white"
          >
            <Search className="h-4 w-4" />
            Find shifts
          </Link>
        </aside>
      </div>
    </main>
  );
}
