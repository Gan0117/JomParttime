import Link from "next/link";
import { Briefcase, ClipboardCheck, Inbox, Plus, Star, UserCheck } from "lucide-react";
import { DashboardHeading, EmptyLine, Panel, StatTile } from "@/frontend/components/layout/DashboardParts";
import { ReviewCard } from "@/frontend/components/reviews/ReviewCard";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTime, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import type { EmployerDashboardDto } from "@/shared/validations/dashboard";

export function EmployerDashboard({ data, companyName }: { data: EmployerDashboardDto; companyName: string | null }) {
  const { stats } = data;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <DashboardHeading
          eyebrow={`Employer · ${companyName ?? "Company"}`}
          title="Shift operations"
          subtitle="Applicants, attendance verification and reviews across your jobs."
        />
        <Link
          href="/employer/jobs/new"
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Post a shift
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Active jobs" value={stats.activeJobs.toString()} icon={Briefcase} />
        <StatTile label="Applications" value={stats.totalApplications.toString()} icon={Inbox} />
        <StatTile label="Selected workers" value={stats.selectedWorkers.toString()} icon={UserCheck} tone="verified" />
        <StatTile
          label="To verify"
          value={stats.pendingVerifications.toString()}
          icon={ClipboardCheck}
          tone={stats.pendingVerifications ? "pending" : "neutral"}
        />
        <StatTile label="Reviews to give" value={stats.reviewsToGive.toString()} icon={Star} tone={stats.reviewsToGive ? "pending" : "neutral"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Upcoming shifts" href="/employer/jobs" linkLabel="My jobs">
            {data.upcomingJobs.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.upcomingJobs.map((job) => (
                  <li key={job.jobId}>
                    <Link href={`/employer/jobs/${job.jobId}`} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#111827] hover:underline">{job.title}</p>
                        <p className="text-[13px] tabular-nums text-[#6b7280]">
                          {formatMytDate(job.startAt)} · {formatMytTimeRange(job.startAt, job.endAt)} · {job.venue}
                        </p>
                        <p className="text-[13px] tabular-nums text-[#374151]">
                          {job.acceptedCount} of {job.requiredWorkers} selected
                          {job.pendingCount ? ` · ${job.pendingCount} pending` : ""}
                        </p>
                      </div>
                      <StatusPill status={job.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>No upcoming shifts. Post one to start receiving applicants.</EmptyLine>
            )}
          </Panel>

          <Panel title="Pending attendance verification">
            {data.pendingVerifications.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.pendingVerifications.map((item) => (
                  <li key={item.attendanceId} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#111827]">{item.workerName}</p>
                      <p className="text-[13px] tabular-nums text-[#6b7280]">
                        {item.jobTitle}
                        {item.checkOutAt ? ` · checked out ${formatMytDate(item.checkOutAt)} ${formatMytTime(item.checkOutAt)}` : ""}
                      </p>
                    </div>
                    <Link
                      href={`/employer/jobs/${item.jobId}/attendance`}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
                    >
                      Verify
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>Nothing waiting for verification.</EmptyLine>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel title="Recent worker reviews" href="/reviews">
            {data.recentReviews.length ? (
              <div className="space-y-3">
                {data.recentReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <EmptyLine>Reviews from workers about your shifts will appear here.</EmptyLine>
            )}
          </Panel>
          {stats.pendingApplications ? (
            <Link
              href="/employer/jobs"
              className="flex items-center justify-between rounded-[20px] bg-[#09090b] p-5 text-white"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Applicants</p>
                <p className="mt-1 font-heading text-lg font-semibold">{stats.pendingApplications} awaiting decision</p>
              </div>
              <span className="text-sm font-semibold text-[#a5b4fc]">Review</span>
            </Link>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
