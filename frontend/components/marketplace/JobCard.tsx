import Link from "next/link";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { formatMytDate, formatMytTimeRange, formatPay } from "@/frontend/components/marketplace/format";
import type { JobSummaryDto } from "@/shared/validations/job";

export function JobCard({ job, href }: { job: JobSummaryDto; href: string }) {
  const spotsLeft = Math.max(job.requiredWorkers - job.acceptedCount, 0);

  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl border border-[#e5e7eb] bg-white p-4 transition hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {job.category ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
              {job.category}
            </p>
          ) : null}
          <h3 className="mt-1 font-heading text-lg font-semibold leading-[26px] text-[#111827] group-hover:text-[#1d4ed8]">
            {job.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-[#6b7280]">{job.companyName}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-[#f3f4f6] px-2.5 py-1 font-mono text-[13px] font-medium tabular-nums text-[#111827]">
          {formatPay(job.hourlyRate, job.totalPayment)}
        </span>
      </div>

      <dl className="mt-4 space-y-1.5 text-[13px] text-[#374151]">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />
          <dd>{formatMytDate(job.startAt)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />
          <dd className="tabular-nums">{formatMytTimeRange(job.startAt, job.endAt)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />
          <dd className="truncate">{job.venue}</dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center gap-1.5 pt-4 text-xs text-[#6b7280]">
        <Users className="h-3.5 w-3.5" />
        <span className="tabular-nums">
          {spotsLeft > 0 ? `${spotsLeft} of ${job.requiredWorkers} spots left` : "All spots filled"}
        </span>
      </div>
    </Link>
  );
}
