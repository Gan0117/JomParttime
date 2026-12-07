import Link from "next/link";
import { Briefcase, ClipboardCheck, Inbox, Plus, Star, UserCheck } from "lucide-react";
import { EmptyLine, Panel, StatTile } from "@/frontend/components/layout/DashboardParts";
import { ReviewCard } from "@/frontend/components/reviews/ReviewCard";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTime, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import { ColumnChart } from "@/frontend/components/viz/ColumnChart";
import { HBarList } from "@/frontend/components/viz/HBarList";
import { RingGauge } from "@/frontend/components/viz/RingGauge";
import { VIZ } from "@/frontend/components/viz/tokens";
import type { EmployerDashboardDto } from "@/shared/validations/dashboard";

function pct(part: number, whole: number): string {
  return whole ? `${Math.round((part / whole) * 100)}%` : "—";
}

export function EmployerDashboard({ data, companyName }: { data: EmployerDashboardDto; companyName: string | null }) {
  const { stats, funnel } = data;
  const seats = data.upcomingJobs.reduce((sum, job) => sum + job.requiredWorkers, 0);
  const filled = data.upcomingJobs.reduce((sum, job) => sum + Math.min(job.acceptedCount, job.requiredWorkers), 0);
  const appsTwoWeeks = data.applicationsByDay.reduce((sum, day) => sum + day.value, 0);
  const totalRatings = data.ratingDistribution.reduce((sum, row) => sum + row.count, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-[20px] border border-[#dbe3f8] bg-[linear-gradient(135deg,#eef2ff_0%,#ffffff_55%,#ffffff_100%)] p-6 text-[#09090b] sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(29,78,216,0.10)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4b5563]">Employer · {companyName ?? "Company"}</p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">Shift operations</h1>
            <p className="mt-1.5 max-w-md text-sm text-[#4b5563]">
              {filled} of {seats} upcoming seats filled · {stats.pendingVerifications} attendance record
              {stats.pendingVerifications === 1 ? "" : "s"} waiting for you.
            </p>
            <Link href="/employer/jobs/new" className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1e40af]">
              <Plus className="h-4 w-4" />
              Post a shift
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-3 sm:justify-start sm:gap-8">
            <Link href="/employer/jobs" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge parts={[{ value: seats ? filled / seats : 0, color: "#3b82f6" }]} center={pct(filled, seats)} caption="filled" size={96} className="h-20 w-20 sm:h-24 sm:w-24" label={`${filled} of ${seats} seats filled`} />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Seats</span>
            </Link>
            <Link href="#pending-verification" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge
                parts={[{ value: funnel.checkedOut ? funnel.verified / funnel.checkedOut : 0, color: "#22c55e" }]}
                center={pct(funnel.verified, funnel.checkedOut)}
                caption="verified"
                size={96} className="h-20 w-20 sm:h-24 sm:w-24"
                label={`${funnel.verified} of ${funnel.checkedOut} completed shifts verified`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Attendance</span>
            </Link>
            <Link href="/reviews" className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-[#1d4ed8]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
              <RingGauge
                parts={[{ value: (data.averageReceived ?? 0) / 5, color: "#f59e0b" }]}
                center={data.averageReceived !== null ? data.averageReceived.toFixed(1) : "—"}
                caption={`${totalRatings} review${totalRatings === 1 ? "" : "s"}`}
                size={96} className="h-20 w-20 sm:h-24 sm:w-24"
                label={`Workers rate you ${data.averageReceived ?? "not yet"} out of 5`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4b5563] transition-colors group-hover:text-[#1d4ed8]">Worker rating</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatTile href="/employer/jobs" label="Active jobs" value={stats.activeJobs.toString()} icon={Briefcase} />
        <StatTile href="/employer/jobs" label="Applications" value={stats.totalApplications.toString()} icon={Inbox} />
        <StatTile href="/employer/jobs" label="Selected workers" value={stats.selectedWorkers.toString()} icon={UserCheck} tone="verified" />
        <StatTile href="#pending-verification" label="To verify" value={stats.pendingVerifications.toString()} icon={ClipboardCheck} tone={stats.pendingVerifications ? "pending" : "neutral"} />
        <StatTile href="/reviews" label="Reviews to give" value={stats.reviewsToGive.toString()} icon={Star} tone={stats.reviewsToGive ? "pending" : "neutral"} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Hiring funnel">
          <HBarList
            ariaLabel="Hiring funnel from application to review"
            max={funnel.applied}
            rows={[
              { label: "Applied", value: funnel.applied, note: `${funnel.pending} still awaiting your decision` },
              { label: "Selected", value: funnel.accepted, note: `${pct(funnel.accepted, funnel.applied)} of applicants` },
              { label: "Checked out", value: funnel.checkedOut, note: `${pct(funnel.checkedOut, funnel.accepted)} of selected completed the shift` },
              { label: "Verified", value: funnel.verified, note: `${pct(funnel.verified, funnel.checkedOut)} of completed shifts verified by PIC` },
              { label: "Reviewed", value: funnel.reviewed, note: `${pct(funnel.reviewed, funnel.checkedOut)} of completed shifts reviewed` },
            ]}
          />
        </Panel>
        <Panel title="Applications · last 14 days">
          <p className="-mt-1 mb-4 text-[13px] text-[#6b7280]">
            <span className="font-heading text-xl font-bold tabular-nums text-[#09090b]">{appsTwoWeeks}</span> new applications
          </p>
          <ColumnChart
            ariaLabel="Applications received per day, last 14 days"
            height={140}
            showEveryLabel={false}
            data={data.applicationsByDay.map((day) => ({
              key: day.key,
              label: new Date(`${day.key}T00:00:00+08:00`).toLocaleDateString("en-MY", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" }),
              value: day.value,
              detail: day.value === 1 ? "1 application" : `${day.value} applications`,
            }))}
          />
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel title="Upcoming shifts · seat fill" href="/employer/jobs" linkLabel="My jobs">
            {data.upcomingJobs.length ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.upcomingJobs.map((job) => (
                  <li key={job.jobId}>
                    <Link href={`/employer/jobs/${job.jobId}`} className="flex items-center gap-3 rounded-2xl border border-[#e5e7eb] p-3.5 transition-colors hover:border-[#1d4ed8]">
                      <RingGauge
                        parts={[
                          { value: Math.min(job.acceptedCount / job.requiredWorkers, 1), color: VIZ.brand },
                          { value: Math.min(job.pendingCount / job.requiredWorkers, 1), color: "#fcd34d" },
                        ]}
                        center={`${job.acceptedCount}/${job.requiredWorkers}`}
                        size={64}
                        stroke={12}
                        label={`${job.acceptedCount} of ${job.requiredWorkers} selected, ${job.pendingCount} pending`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#111827]" title={job.title}>{job.title}</p>
                        <p className="text-[12px] tabular-nums text-[#6b7280]">
                          {formatMytDate(job.startAt)} · {formatMytTimeRange(job.startAt, job.endAt)}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusPill status={job.status} />
                          {job.pendingCount ? <span className="text-[12px] font-medium text-[#b45309]">{job.pendingCount} pending</span> : null}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyLine>No upcoming shifts. Post one to start receiving applicants.</EmptyLine>
            )}
            {data.upcomingJobs.length ? (
              <p className="mt-3 flex flex-wrap gap-4 text-[12px] text-[#6b7280]">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />Selected</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#fcd34d]" />Pending decision</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#f3f4f6]" />Open seat</span>
              </p>
            ) : null}
          </Panel>

          <Panel id="pending-verification" title="Pending attendance verification">
            {data.pendingVerifications.length ? (
              <ul className="divide-y divide-[#e5e7eb]">
                {data.pendingVerifications.map((item) => (
                  <li key={item.attendanceId} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[#fef3c7] text-[13px] font-bold text-[#b45309]">
                      {item.workerName.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#111827]">{item.workerName}</p>
                      <p className="text-[13px] tabular-nums text-[#6b7280]">
                        {item.jobTitle}
                        {item.checkOutAt ? ` · checked out ${formatMytDate(item.checkOutAt)} ${formatMytTime(item.checkOutAt)}` : ""}
                      </p>
                    </div>
                    <Link href={`/employer/jobs/${item.jobId}/attendance`} className="inline-flex min-h-[44px] items-center rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1f2937]">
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
          <Panel title="How workers rate you" href="/reviews">
            <HBarList
              ariaLabel="Ratings received from workers by star"
              rows={data.ratingDistribution.map((row) => ({ label: `${row.stars} ★`, value: row.count }))}
            />
            {data.recentReviews.length ? (
              <div className="mt-4 space-y-3">
                {data.recentReviews.slice(0, 2).map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[12px] text-[#6b7280]">Worker reviews appear after their first checked-out shift.</p>
            )}
          </Panel>
        </aside>
      </div>
    </main>
  );
}
