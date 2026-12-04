import Link from "next/link";
import { ArrowLeft, Building2, Globe, MapPin, Shirt } from "lucide-react";
import { ApplyPanel } from "@/frontend/components/marketplace/ApplyPanel";
import { ConflictBanner } from "@/frontend/components/marketplace/ConflictBanner";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import {
  formatMytDate,
  formatMytTime,
  formatPay,
  formatTotalPay,
  shiftHours,
} from "@/frontend/components/marketplace/format";
import type { JobDetailDto } from "@/shared/validations/job";

function RailStep({ title, meta, live }: { title: string; meta: string; live?: boolean }) {
  return (
    <li className="relative pl-6">
      <span
        aria-hidden
        className={
          live
            ? "absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-[#22c55e] ring-4 ring-[#dcfce7]"
            : "absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#d1d5db] bg-white"
        }
      />
      <p className="text-sm font-semibold text-[#111827]">{title}</p>
      <p className="text-xs tabular-nums text-[#6b7280]">{meta}</p>
    </li>
  );
}

export function JobDetailView({ job }: { job: JobDetailDto }) {
  const spotsLeft = Math.max(job.requiredWorkers - job.acceptedCount, 0);
  const total = formatTotalPay(job.totalPayment);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Link
        href="/marketplace"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[#6b7280] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="mt-2 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={job.status} />
              {job.category ? (
                <span className="rounded-md bg-[#f3f4f6] px-2 py-0.5 text-xs font-medium text-[#374151]">
                  {job.category}
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 font-heading text-2xl font-bold tracking-[-0.025em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
              {job.title}
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-base text-[#6b7280]">
              <Building2 className="h-4 w-4" />
              {job.employer.companyName}
              {job.employer.industry ? ` · ${job.employer.industry}` : ""}
            </p>
          </div>

          <ConflictBanner conflicts={job.conflicts} bufferWarnings={job.bufferWarnings} />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Pay", formatPay(job.hourlyRate, job.totalPayment)],
              ["Hours", `${shiftHours(job.startAt, job.endAt)} hrs`],
              ["Total", total ?? "—"],
              ["Spots left", `${spotsLeft} / ${job.requiredWorkers}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-[#e5e7eb] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">{label}</p>
                <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-[#09090b]">{value}</p>
              </div>
            ))}
          </div>

          <section>
            <h2 className="font-heading text-lg font-semibold text-[#111827]">About this shift</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-[22px] text-[#374151]">{job.description}</p>
          </section>

          {job.dressCode || job.instructions ? (
            <section className="space-y-3 rounded-2xl border border-[#e5e7eb] p-4 sm:p-6">
              {job.dressCode ? (
                <div className="flex gap-3">
                  <Shirt className="mt-0.5 h-4 w-4 shrink-0 text-[#6b7280]" />
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">Dress code</p>
                    <p className="text-sm text-[#374151]">{job.dressCode}</p>
                  </div>
                </div>
              ) : null}
              {job.instructions ? (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6b7280]" />
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">Reporting instructions</p>
                    <p className="text-sm text-[#374151]">{job.instructions}</p>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">Shift schedule</p>
            <p className="mt-2 font-heading text-base font-semibold text-[#111827]">{formatMytDate(job.startAt)}</p>
            <ol className="relative mt-4 space-y-4 before:absolute before:bottom-2 before:left-[4.5px] before:top-2 before:w-px before:bg-[#e5e7eb]">
              <RailStep title="Shift starts" meta={`${formatMytTime(job.startAt)} MYT`} live={job.status === "OPEN"} />
              <RailStep title="Shift ends" meta={`${formatMytTime(job.endAt)} MYT`} />
            </ol>
            <div className="mt-5 space-y-2">
              <div className="flex items-start gap-2 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2 text-[13px] text-[#374151]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {job.venue}
                  {job.address ? <span className="block text-[#6b7280]">{job.address}</span> : null}
                </span>
              </div>
              {job.employer.website ? (
                <a
                  href={job.employer.website}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2 text-[13px] text-[#1d4ed8]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span className="truncate">{job.employer.website}</span>
                </a>
              ) : null}
            </div>
            <div className="mt-5">
              <ApplyPanel job={job} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
