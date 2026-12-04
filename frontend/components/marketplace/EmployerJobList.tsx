import Link from "next/link";
import { Briefcase, ChevronRight, Plus } from "lucide-react";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange, formatPay } from "@/frontend/components/marketplace/format";
import type { EmployerJobDto } from "@/shared/validations/job";

export function EmployerJobList({ jobs }: { jobs: EmployerJobDto[] }) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-[20px] border border-[#e5e7eb] p-10 text-center">
        <Briefcase className="mx-auto h-8 w-8 text-[#9ca3af]" />
        <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">No jobs yet</h2>
        <p className="mt-1 text-sm text-[#6b7280]">
          Post your first shift, or paste a job blast into the Bot to create drafts.
        </p>
        <Link href="/employer/jobs/new" className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" />
          Post a Shift
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li key={job.id}>
          <Link
            href={`/employer/jobs/${job.id}`}
            className="group flex items-center gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-4 transition hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] sm:p-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={job.status} />
                {job.counts.pending > 0 ? (
                  <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[#1d4ed8]">
                    {job.counts.pending} new {job.counts.pending === 1 ? "applicant" : "applicants"}
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 font-heading text-base font-semibold text-[#111827] group-hover:text-[#1d4ed8]">{job.title}</p>
              <p className="text-[13px] tabular-nums text-[#374151]">
                {formatMytDate(job.startAt)} · {formatMytTimeRange(job.startAt, job.endAt)} · {formatPay(job.hourlyRate, job.totalPayment)}
              </p>
              <p className="truncate text-[13px] text-[#6b7280]">{job.venue}</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="font-heading text-lg font-semibold tabular-nums text-[#09090b]">
                {job.counts.accepted}/{job.requiredWorkers}
              </p>
              <p className="text-xs text-[#6b7280]">selected</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#9ca3af]" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
