"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import type { JobDetailDto } from "@/shared/validations/job";

const BLOCK_LABEL: Record<string, string> = {
  JOB_NOT_OPEN: "Shift Closed",
  JOB_STARTED: "Shift Already Started",
  NOT_WORKER: "Worker accounts can apply",
};

export function ApplyPanel({ job }: { job: JobDetailDto }) {
  const router = useRouter();
  const [applied, setApplied] = useState(Boolean(job.myApplication));
  const [submitting, setSubmitting] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const hasConflict = job.conflicts.length > 0;

  async function apply() {
    setSubmitting(true);
    try {
      await apiClient(`/api/jobs/${job.id}/apply`, {
        method: "POST",
        body: JSON.stringify({ acknowledgeConflict: acknowledged }),
      });
      setApplied(true);
      toast.success("Application sent. You'll see the employer's decision in My Applications.");
      startTransition(() => router.refresh());
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to apply right now.");
    } finally {
      setSubmitting(false);
    }
  }

  if (applied || job.myApplication) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2 text-[13px] text-[#374151]">
          <CheckCircle2 className="h-4 w-4 text-[#16a34a]" />
          You applied for this shift.
        </div>
        <Link
          href="/applications"
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-sm font-semibold text-[#111827] hover:bg-[#f3f4f6]"
        >
          View My Applications
        </Link>
      </div>
    );
  }

  if (!job.canApply) {
    return (
      <button
        type="button"
        disabled
        className="h-12 w-full rounded-full bg-[#f3f4f6] text-sm font-semibold text-[#9ca3af]"
      >
        {BLOCK_LABEL[job.applyBlockReason ?? ""] ?? "Applications unavailable"}
      </button>
    );
  }

  return (
    <div className="space-y-3">
      {hasConflict ? (
        <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border border-[#fecaca] bg-white p-3 text-[13px] text-[#374151]">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(event) => setAcknowledged(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#09090b]"
          />
          I understand this overlaps with another shift and still want to apply.
        </label>
      ) : null}
      <button
        type="button"
        onClick={apply}
        disabled={submitting || (hasConflict && !acknowledged)}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#09090b] text-sm font-semibold text-white hover:bg-[#18181b] disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Apply for Shift
      </button>
    </div>
  );
}
