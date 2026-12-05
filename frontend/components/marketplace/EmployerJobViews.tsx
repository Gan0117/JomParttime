import Link from "next/link";
import { Briefcase, Camera, ChevronRight, Users } from "lucide-react";
import { EmployerJobList } from "@/frontend/components/marketplace/EmployerJobList";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import { SegmentBar } from "@/frontend/components/viz/SegmentBar";
import { cn } from "@/frontend/lib/utils";
import type { EmployerJobDto } from "@/shared/validations/job";

export type EmployerJobsViewKey = "all" | "applications" | "attendance";

const TABS: { key: EmployerJobsViewKey; label: string; href: string; icon: typeof Briefcase }[] = [
  { key: "all", label: "All shifts", href: "/employer/jobs", icon: Briefcase },
  { key: "applications", label: "Applications", href: "/employer/jobs?view=applications", icon: Users },
  { key: "attendance", label: "Attendance", href: "/employer/jobs?view=attendance", icon: Camera },
];

function Badge({ children, tone }: { children: React.ReactNode; tone: "blue" | "amber" | "green" | "red" | "gray" }) {
  const cls = {
    blue: "bg-[#eff6ff] text-[#1d4ed8]",
    amber: "bg-[#fffbeb] text-[#b45309]",
    green: "bg-[#ecfdf5] text-[#047857]",
    red: "bg-[#fef2f2] text-[#b91c1c]",
    gray: "bg-[#f3f4f6] text-[#4b5563]",
  }[tone];
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums", cls)}>{children}</span>;
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[20px] border border-[#e5e7eb] p-10 text-center">
      <h2 className="font-heading text-lg font-semibold text-[#09090b]">{title}</h2>
      <p className="mt-1 text-sm text-[#6b7280]">{body}</p>
    </div>
  );
}

function RowShell({ href, children, cta }: { href: string; children: React.ReactNode; cta: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-4 transition hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] sm:p-5"
    >
      <div className="min-w-0 flex-1">{children}</div>
      <span className="hidden shrink-0 text-sm font-semibold text-[#1d4ed8] sm:inline">{cta}</span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#9ca3af]" />
    </Link>
  );
}

function JobLine({ job }: { job: EmployerJobDto }) {
  return (
    <>
      <p className="mt-1.5 break-words font-heading text-base font-semibold text-[#111827] group-hover:text-[#1d4ed8]">{job.title}</p>
      <p className="text-[13px] tabular-nums text-[#374151]">
        {formatMytDate(job.startAt)} · {formatMytTimeRange(job.startAt, job.endAt)}
      </p>
    </>
  );
}

function ApplicationsView({ jobs }: { jobs: EmployerJobDto[] }) {
  const rows = jobs
    .filter((job) => job.counts.pending + job.counts.accepted + job.counts.rejected + job.counts.withdrawn > 0)
    .sort((a, b) => b.counts.pending - a.counts.pending || a.startAt.localeCompare(b.startAt));
  const pendingTotal = rows.reduce((sum, job) => sum + job.counts.pending, 0);

  if (!rows.length) {
    return <Empty title="No applications yet" body="Applicants for your open shifts will be listed here, newest decisions first." />;
  }
  return (
    <>
      <p className="mb-3 text-sm text-[#6b7280]">
        {pendingTotal
          ? `${pendingTotal} applicant${pendingTotal === 1 ? "" : "s"} waiting for your decision across ${rows.filter((j) => j.counts.pending).length} shift${rows.filter((j) => j.counts.pending).length === 1 ? "" : "s"}.`
          : "No applicants waiting. Every application has a decision."}
      </p>
      <ul className="space-y-3">
        {rows.map((job) => (
          <li key={job.id}>
            <RowShell href={`/employer/jobs/${job.id}#applicants`} cta={job.counts.pending ? "Review applicants" : "View applicants"}>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={job.status} />
                {job.counts.pending ? <Badge tone="blue">{job.counts.pending} awaiting decision</Badge> : null}
                <Badge tone="green">
                  {job.counts.accepted}/{job.requiredWorkers} selected
                </Badge>
                {job.counts.rejected ? <Badge tone="gray">{job.counts.rejected} not selected</Badge> : null}
                {job.counts.withdrawn ? <Badge tone="gray">{job.counts.withdrawn} withdrew</Badge> : null}
              </div>
              <JobLine job={job} />
            </RowShell>
          </li>
        ))}
      </ul>
    </>
  );
}

function AttendanceView({ jobs }: { jobs: EmployerJobDto[] }) {
  const rows = jobs
    .filter((job) => job.counts.accepted > 0)
    .sort(
      (a, b) =>
        b.attendance.awaitingVerification - a.attendance.awaitingVerification ||
        a.startAt.localeCompare(b.startAt)
    );
  const toVerify = rows.reduce((sum, job) => sum + job.attendance.awaitingVerification, 0);

  if (!rows.length) {
    return <Empty title="No attendance to track yet" body="Once you accept workers, their check-in, check-out and your verification show up here per shift." />;
  }
  return (
    <>
      <p className="mb-3 text-sm text-[#6b7280]">
        {toVerify
          ? `${toVerify} check-out${toVerify === 1 ? "" : "s"} waiting for you to inspect the photos and verify or flag.`
          : "Nothing waiting for verification right now."}
      </p>
      <ul className="space-y-3">
        {rows.map((job) => {
          const a = job.attendance;
          return (
            <li key={job.id}>
              <RowShell href={`/employer/jobs/${job.id}/attendance`} cta={a.awaitingVerification ? "Verify attendance" : "Open attendance"}>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={job.status} />
                  {a.awaitingVerification ? <Badge tone="amber">{a.awaitingVerification} to verify</Badge> : null}
                  {a.flagged ? <Badge tone="red">{a.flagged} flagged</Badge> : null}
                </div>
                <JobLine job={job} />
                <div className="mt-3 max-w-md">
                  <SegmentBar
                    ariaLabel={`Attendance for ${job.title}`}
                    segments={[
                      { label: "Verified", count: a.verified, tone: "verified" },
                      { label: "To verify", count: a.awaitingVerification, tone: "pending" },
                      { label: "Checked in", count: a.checkedIn, tone: "ink" },
                      { label: "Flagged", count: a.flagged, tone: "conflict" },
                      { label: "Not started", count: a.notStarted, tone: "neutral" },
                    ]}
                  />
                </div>
              </RowShell>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** `/employer/jobs` with three views: all shifts, applications, attendance (employer nav §15.3). */
export function EmployerJobViews({ jobs, view }: { jobs: EmployerJobDto[]; view: EmployerJobsViewKey }) {
  return (
    <>
      <nav aria-label="Job views" className="flex flex-wrap gap-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.key === view;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 text-sm font-medium",
                active ? "border-[#09090b] bg-[#09090b] text-white" : "border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6]"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-5">
        {view === "applications" ? (
          <ApplicationsView jobs={jobs} />
        ) : view === "attendance" ? (
          <AttendanceView jobs={jobs} />
        ) : (
          <EmployerJobList jobs={jobs} />
        )}
      </div>
    </>
  );
}
