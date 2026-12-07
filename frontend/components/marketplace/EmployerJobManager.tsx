"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { ArrowLeft, Camera, ExternalLink, Loader2, Pencil, Users } from "lucide-react";
import { toast } from "sonner";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { ApplicantCard } from "@/frontend/components/marketplace/ApplicantCard";
import { JobForm } from "@/frontend/components/marketplace/JobForm";
import { StatusPill } from "@/frontend/components/marketplace/StatusPill";
import { formatMytDate, formatMytTimeRange, formatPay } from "@/frontend/components/marketplace/format";
import type { ApplicantDto, EmployerJobDto } from "@/shared/validations/job";

type Action = { label: string; status?: "OPEN" | "CLOSED" | "CANCELLED"; remove?: boolean; confirm?: string; primary?: boolean };

function actionsFor(status: EmployerJobDto["status"], hasApplicants: boolean): Action[] {
  switch (status) {
    case "DRAFT":
      return [
        { label: "Publish", status: "OPEN", primary: true },
        hasApplicants
          ? { label: "Cancel job", status: "CANCELLED", confirm: "Cancel this job? This cannot be undone." }
          : { label: "Delete draft", remove: true, confirm: "Delete this draft permanently? This cannot be undone." },
      ];
    case "OPEN":
      return [
        { label: "Close applications", status: "CLOSED" },
        { label: "Cancel job", status: "CANCELLED", confirm: "Cancel this job? Accepted workers should be informed. This cannot be undone." },
      ];
    case "CLOSED":
      return [
        { label: "Reopen", status: "OPEN", primary: true },
        { label: "Cancel job", status: "CANCELLED", confirm: "Cancel this job? This cannot be undone." },
      ];
    default:
      return [];
  }
}

export function EmployerJobManager({ job, applicants }: { job: EmployerJobDto; applicants: ApplicantDto[] }) {
  const router = useRouter();
  const [localJob, setLocalJob] = useState(job);
  const [localApplicants, setLocalApplicants] = useState(applicants);
  // Re-sync optimistic copies when router.refresh() delivers fresh server props
  // (e.g. after "Edit details" is saved), otherwise the old title/times stick.
  const [syncedJob, setSyncedJob] = useState(job);
  const [syncedApplicants, setSyncedApplicants] = useState(applicants);
  if (job !== syncedJob) {
    setSyncedJob(job);
    setLocalJob(job);
  }
  if (applicants !== syncedApplicants) {
    setSyncedApplicants(applicants);
    setLocalApplicants(applicants);
  }
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(action: Action) {
    if (action.confirm && !window.confirm(action.confirm)) return;
    const prevJob = localJob;
    setBusy(action.label);
    if (action.status) {
      setLocalJob((curr) => ({ ...curr, status: action.status! }));
    }
    try {
      if (action.remove) {
        await apiClient(`/api/jobs/${job.id}`, { method: "DELETE" });
        toast.success("Draft deleted.");
        router.push("/employer/jobs");
        return;
      }
      await apiClient(`/api/jobs/${job.id}`, { method: "PUT", body: JSON.stringify({ status: action.status }) });
      toast.success(`Job ${action.status === "OPEN" ? "is now open" : action.status === "CLOSED" ? "closed" : "cancelled"}.`);
      startTransition(() => router.refresh());
    } catch (error) {
      setLocalJob(prevJob);
      toast.error(error instanceof ApiClientError ? error.message : "Unable to update job.");
    } finally {
      setBusy(null);
    }
  }

  const actions = actionsFor(localJob.status, localApplicants.length > 0);
  const pending = localApplicants.filter((a) => a.status === "PENDING");
  const accepted = localApplicants.filter((a) => a.status === "ACCEPTED");
  const others = localApplicants.filter((a) => a.status === "REJECTED" || a.status === "WITHDRAWN");
  const jobClosed = localJob.status === "CANCELLED";

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Link href="/employer/jobs" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[#6b7280] hover:text-[#111827]">
        <ArrowLeft className="h-4 w-4" />
        Back to My Jobs
      </Link>

      <section className="mt-2 rounded-[20px] border border-[#e5e7eb] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <StatusPill status={localJob.status} />
            <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b]">{localJob.title}</h1>
            <p className="mt-1 text-sm tabular-nums text-[#374151]">
              {formatMytDate(localJob.startAt)} · {formatMytTimeRange(localJob.startAt, localJob.endAt)} · {formatPay(localJob.hourlyRate, localJob.totalPayment)}
            </p>
            <p className="text-sm text-[#6b7280]">{localJob.venue}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {localJob.status === "OPEN" ? (
              <Link href={`/marketplace/${localJob.id}`} className="inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]">
                <ExternalLink className="h-4 w-4" />
                View listing
              </Link>
            ) : null}
            {localJob.status !== "CANCELLED" && !editing ? (
              <button type="button" onClick={() => setEditing(true)} className="inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]">
                <Pencil className="h-4 w-4" />
                Edit details
              </button>
            ) : null}
          </div>
        </div>

        {editing ? (
          <div className="mt-6 border-t border-[#f0f1f4] pt-6">
            <JobForm job={job} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#f0f1f4] pt-4">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => run(action)}
                disabled={busy !== null}
                className={
                  action.primary
                    ? "inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#09090b] px-4 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]"
                    : "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] disabled:text-[#9ca3af]"
                }
              >
                {busy === action.label ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {action.label}
              </button>
            ))}
            <Link
              href={`/employer/jobs/${job.id}/attendance`}
              className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
            >
              <Camera className="h-4 w-4" />
              Attendance
            </Link>
          </div>
        )}
      </section>

      <section id="applicants" className="mt-8 scroll-mt-24">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">Applicants</p>
            <h2 className="mt-1 font-heading text-xl font-bold text-[#09090b]">
              <span className="tabular-nums">{accepted.length}</span> of{" "}
              <span className="tabular-nums">{job.requiredWorkers}</span> workers selected
            </h2>
          </div>
          <span className="text-sm text-[#6b7280] tabular-nums">{pending.length} pending</span>
        </div>

        {applicants.length === 0 ? (
          <div className="mt-4 rounded-[20px] border border-[#e5e7eb] p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-[#9ca3af]" />
            <p className="mt-3 text-sm text-[#6b7280]">
              {job.status === "OPEN" ? "No applications yet. They'll appear here as workers apply." : "Publish this job to start receiving applications."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {[
              ["Pending review", pending],
              ["Selected", accepted],
              ["Not selected / withdrawn", others],
            ].map(([title, list]) =>
              (list as ApplicantDto[]).length ? (
                <div key={title as string}>
                  <h3 className="mb-2 text-sm font-semibold text-[#374151]">{title as string}</h3>
                  <ul className="space-y-3">
                    {(list as ApplicantDto[]).map((applicant) => (
                      <ApplicantCard
                        key={applicant.applicationId}
                        applicant={applicant}
                        jobClosed={jobClosed}
                        onStatusChange={(appId, nextStatus) =>
                          setLocalApplicants((prev) =>
                            prev.map((a) =>
                              a.applicationId === appId ? { ...a, status: nextStatus } : a
                            )
                          )
                        }
                      />
                    ))}
                  </ul>
                </div>
              ) : null
            )}
          </div>
        )}
      </section>
    </main>
  );
}
