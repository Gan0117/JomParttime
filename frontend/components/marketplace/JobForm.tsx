"use client";

import { useRouter } from "next/navigation";
import { startTransition, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { JOB_CATEGORIES } from "@/frontend/components/marketplace/JobFilters";
import { formatMytDate, toMytDateInput, toMytTimeInput } from "@/frontend/components/marketplace/format";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import type { EmployerJobDto } from "@/shared/validations/job";

interface JobFormProps {
  /** Omit to create a new job. */
  job?: EmployerJobDto;
  onSaved?: () => void;
  onCancel?: () => void;
}

const fieldClass = "h-11 rounded-xl border-[#e5e7eb] shadow-none";
const labelClass = "text-sm font-medium text-[#111827]";

function numberOrNull(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function JobForm({ job, onSaved, onCancel }: JobFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState<"publish" | "draft" | "save" | null>(null);
  const [endDate, setEndDate] = useState("");
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [specificDate, setSpecificDate] = useState("");
  const [form, setForm] = useState({
    title: job?.title ?? "",
    category: job?.category ?? "",
    description: job?.description ?? "",
    venue: job?.venue ?? "",
    address: job?.address ?? "",
    jobDate: job ? toMytDateInput(job.startAt) : "",
    startTime: job ? toMytTimeInput(job.startAt) : "",
    endTime: job ? toMytTimeInput(job.endAt) : "",
    hourlyRate: job?.hourlyRate?.toString() ?? "",
    totalPayment: job?.totalPayment?.toString() ?? "",
    requiredWorkers: job?.requiredWorkers?.toString() ?? "1",
    dressCode: job?.dressCode ?? "",
    instructions: job?.instructions ?? "",
  });

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const previewDates = useMemo(() => {
    if (job) return form.jobDate ? [form.jobDate] : [];
    const rangeDates = expandExtractedJobDates(
      {
        jobDate: form.jobDate || null,
        endDate: endDate.trim() || null,
        jobDates: [],
      },
      14
    );
    return Array.from(new Set([...rangeDates, ...extraDates]))
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 14);
  }, [job, form.jobDate, endDate, extraDates]);

  function addSpecificDate() {
    if (!specificDate) return;
    if (previewDates.length >= 14) {
      toast.error("You can create up to 14 shift days at once.");
      return;
    }
    setExtraDates((prev) =>
      Array.from(new Set([...prev, specificDate])).sort((a, b) =>
        a.localeCompare(b)
      )
    );
    setSpecificDate("");
  }

  async function submit(mode: "publish" | "draft" | "save") {
    setSaving(mode);
    const payload = {
      title: form.title,
      category: form.category,
      description: form.description,
      venue: form.venue,
      address: form.address,
      jobDate: form.jobDate,
      startTime: form.startTime,
      endTime: form.endTime,
      hourlyRate: numberOrNull(form.hourlyRate),
      totalPayment: numberOrNull(form.totalPayment),
      requiredWorkers: Number.parseInt(form.requiredWorkers, 10) || 0,
      dressCode: form.dressCode,
      instructions: form.instructions,
    };

    try {
      if (job) {
        await apiClient(`/api/jobs/${job.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success("Job updated.");
                onSaved?.();
        startTransition(() => router.refresh());
      } else {
        const { job: created, jobs } = await apiClient<{
          job: EmployerJobDto;
          jobs?: EmployerJobDto[];
        }>("/api/jobs", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            endDate: endDate.trim() || null,
            ...(previewDates.length > 1 ? { jobDates: previewDates } : {}),
            publish: mode === "publish",
          }),
        });
        const count = jobs?.length ?? 1;
        if (count > 1) {
          toast.success(
            mode === "publish"
              ? `Published ${count} shifts to the marketplace.`
              : `Saved ${count} draft shifts.`
          );
          router.push("/employer/jobs");
        } else {
          toast.success(mode === "publish" ? "Shift published to the marketplace." : "Draft saved.");
          router.push(`/employer/jobs/${created.id}`);
        }
      }
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to save job.");
    } finally {
      setSaving(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(job ? "save" : "publish");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_220px]">
        <label className="space-y-1.5">
          <span className={labelClass}>Job title *</span>
          <Input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Mid Valley Event Crew" className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Category</span>
          <Input list="job-categories" value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="e.g. Event Crew" className={fieldClass} />
          <datalist id="job-categories">
            {JOB_CATEGORIES.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className={labelClass}>Description *</span>
        <Textarea required rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What will workers do on this shift?" className="rounded-xl border-[#e5e7eb] shadow-none" />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className={labelClass}>Venue *</span>
          <Input required value={form.venue} onChange={(e) => set("venue", e.target.value)} placeholder="e.g. Suria KLCC" className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Address (optional)</span>
          <Input value={form.address} onChange={(e) => set("address", e.target.value)} className={fieldClass} />
        </label>
      </div>

      <div className={job ? "grid grid-cols-1 gap-4 sm:grid-cols-3" : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"}>
        <label className="space-y-1.5">
          <span className={labelClass}>{job ? "Date (MYT) *" : "Start date (MYT) *"}</span>
          <Input required type="date" value={form.jobDate} onChange={(e) => set("jobDate", e.target.value)} className={fieldClass} />
        </label>
        {!job ? (
          <label className="space-y-1.5">
            <span className={labelClass}>End date (optional)</span>
            <Input type="date" min={form.jobDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={fieldClass} />
          </label>
        ) : null}
        <label className="space-y-1.5">
          <span className={labelClass}>Start time *</span>
          <Input required type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>End time *</span>
          <Input required type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} className={fieldClass} />
        </label>
      </div>

      {!job ? (
        <div className="rounded-2xl border border-[#e5e7eb] bg-[#fafafa] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#374151]">
              Non-consecutive dates (optional, max 14 days total)
            </span>
            {previewDates.length > 1 ? (
              <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-semibold text-[#4338ca] tabular-nums">
                {previewDates.length} shift days will be created
              </span>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Input
              type="date"
              aria-label="Add specific date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="h-10 w-auto min-w-[160px] rounded-full border-[#e5e7eb] bg-white px-3 text-xs"
            />
            <button
              type="button"
              onClick={addSpecificDate}
              disabled={!specificDate}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-[#e5e7eb] bg-white px-3.5 text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add specific date
            </button>
          </div>
          {extraDates.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {extraDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e5e7eb] bg-white px-2.5 py-1 text-xs font-medium text-[#111827]"
                >
                  {formatMytDate(`${d}T12:00:00+08:00`)}
                  <button
                    type="button"
                    aria-label={`Remove ${d}`}
                    onClick={() => setExtraDates((prev) => prev.filter((item) => item !== d))}
                    className="text-[#6b7280] hover:text-[#111827]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className={labelClass}>Hourly rate (RM)</span>
          <Input type="number" inputMode="decimal" min={0} step="0.01" value={form.hourlyRate} onChange={(e) => set("hourlyRate", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Total payment (RM)</span>
          <Input type="number" inputMode="decimal" min={0} step="0.01" value={form.totalPayment} onChange={(e) => set("totalPayment", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Workers needed *</span>
          <Input required type="number" min={1} max={500} value={form.requiredWorkers} onChange={(e) => set("requiredWorkers", e.target.value)} className={fieldClass} />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className={labelClass}>Dress code (optional)</span>
          <Input value={form.dressCode} onChange={(e) => set("dressCode", e.target.value)} placeholder="e.g. Black tee, black pants" className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Reporting instructions (optional)</span>
          <Input value={form.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Where and when to report" className={fieldClass} />
        </label>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button type="button" onClick={onCancel} className="h-11 rounded-full border border-[#e5e7eb] px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]">
            Cancel
          </button>
        ) : null}
        {job ? (
          <button type="submit" disabled={saving !== null} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save Changes
          </button>
        ) : (
          <>
            <button type="button" onClick={() => void submit("draft")} disabled={saving !== null} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#e5e7eb] px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] disabled:text-[#9ca3af]">
              {saving === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save as Draft
            </button>
            <button type="submit" disabled={saving !== null} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]">
              {saving === "publish" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Publish Shift
            </button>
          </>
        )}
      </div>
    </form>
  );
}
