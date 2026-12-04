"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { JOB_CATEGORIES } from "@/frontend/components/marketplace/JobFilters";
import { toMytDateInput, toMytTimeInput } from "@/frontend/components/marketplace/format";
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
        router.refresh();
      } else {
        const { job: created } = await apiClient<{ job: EmployerJobDto }>("/api/jobs", {
          method: "POST",
          body: JSON.stringify({ ...payload, publish: mode === "publish" }),
        });
        toast.success(mode === "publish" ? "Shift published to the marketplace." : "Draft saved.");
        router.push(`/employer/jobs/${created.id}`);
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
          <span className={labelClass}>Address</span>
          <Input value={form.address} onChange={(e) => set("address", e.target.value)} className={fieldClass} />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className={labelClass}>Date (MYT) *</span>
          <Input required type="date" value={form.jobDate} onChange={(e) => set("jobDate", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Start time *</span>
          <Input required type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>End time *</span>
          <Input required type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} className={fieldClass} />
        </label>
      </div>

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
          <span className={labelClass}>Dress code</span>
          <Input value={form.dressCode} onChange={(e) => set("dressCode", e.target.value)} placeholder="e.g. Black tee, black pants" className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Reporting instructions</span>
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
