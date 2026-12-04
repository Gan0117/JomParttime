"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/frontend/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type { EmployerBotJobDto } from "@/shared/validations/employer-bot";

interface EmployerJobEditDialogProps {
  job: EmployerBotJobDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (job: EmployerBotJobDto) => void;
}

function toMytDateInput(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function toMytTimeInput(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function EmployerJobEditDialog({
  job,
  open,
  onOpenChange,
  onUpdated,
}: EmployerJobEditDialogProps) {
  if (!job) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] border border-[#e5e7eb] bg-white sm:max-w-xl">
        <EmployerJobEditFormInner
          key={job.id + job.updatedAt}
          job={job}
          onOpenChange={onOpenChange}
          onUpdated={onUpdated}
        />
      </DialogContent>
    </Dialog>
  );
}

function EmployerJobEditFormInner({
  job,
  onOpenChange,
  onUpdated,
}: {
  job: EmployerBotJobDto;
  onOpenChange: (open: boolean) => void;
  onUpdated: (job: EmployerBotJobDto) => void;
}) {
  const [title, setTitle] = useState(job.title);
  const [description, setDescription] = useState(job.description);
  const [venue, setVenue] = useState(job.venue);
  const [jobDate, setJobDate] = useState(toMytDateInput(job.startAt));
  const [startTime, setStartTime] = useState(toMytTimeInput(job.startAt));
  const [endTime, setEndTime] = useState(toMytTimeInput(job.endAt));
  const [requiredWorkers, setRequiredWorkers] = useState(
    String(job.requiredWorkers)
  );
  const [hourlyRate, setHourlyRate] = useState(
    job.hourlyRate !== null ? String(job.hourlyRate) : ""
  );
  const [totalPayment, setTotalPayment] = useState(
    job.totalPayment !== null ? String(job.totalPayment) : ""
  );
  const [dressCode, setDressCode] = useState(job.dressCode ?? "");
  const [instructions, setInstructions] = useState(job.instructions ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(publishNow: boolean) {
    setErrorMessage(null);

    const workersNum = Number(requiredWorkers);
    if (!Number.isInteger(workersNum) || workersNum < 1) {
      setErrorMessage("Required workers must be at least 1.");
      return;
    }

    const parsedHourly =
      hourlyRate.trim().length > 0 ? Number(hourlyRate.trim()) : null;
    const parsedTotal =
      totalPayment.trim().length > 0 ? Number(totalPayment.trim()) : null;

    if (
      (parsedHourly !== null &&
        (Number.isNaN(parsedHourly) || parsedHourly < 0)) ||
      (parsedTotal !== null && (Number.isNaN(parsedTotal) || parsedTotal < 0))
    ) {
      setErrorMessage("Pay rates must be valid positive numbers.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { job: updated } = await apiClient<{ job: EmployerBotJobDto }>(
        `/api/bot/employer/${job.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: publishNow ? "publish" : "update",
            fields: {
              title: title.trim(),
              description: description.trim(),
              venue: venue.trim(),
              jobDate,
              startTime,
              endTime,
              requiredWorkers: workersNum,
              hourlyRate: parsedHourly,
              totalPayment: parsedTotal,
              dressCode: dressCode.trim() || null,
              instructions: instructions.trim() || null,
            },
          }),
        }
      );

      toast.success(
        publishNow
          ? `"${updated.title}" published to the Marketplace!`
          : `"${updated.title}" draft saved.`
      );
      onUpdated(updated);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to update job right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-heading text-lg font-bold text-[#09090b]">
          Edit Employer Shift ({job.status})
        </DialogTitle>
        <DialogDescription className="text-sm text-[#6b7280]">
          Review and refine extracted details before publishing to the
          JomParttime Marketplace.
        </DialogDescription>
      </DialogHeader>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
        >
          {errorMessage}
        </div>
      )}

      <div className="space-y-3.5 py-1">
        <div>
          <label
            htmlFor="emp-job-title"
            className="mb-1 block text-xs font-medium text-[#111827]"
          >
            Job Title
          </label>
          <Input
            id="emp-job-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-10 rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="emp-job-desc"
            className="mb-1 block text-xs font-medium text-[#111827]"
          >
            Description
          </label>
          <Textarea
            id="emp-job-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="emp-job-venue"
            className="mb-1 block text-xs font-medium text-[#111827]"
          >
            Venue
          </label>
          <Input
            id="emp-job-venue"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="h-10 rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="emp-job-date"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Date (MYT)
            </label>
            <Input
              id="emp-job-date"
              type="date"
              value={jobDate}
              onChange={(e) => setJobDate(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="emp-job-start"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Start Time
            </label>
            <Input
              id="emp-job-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="emp-job-end"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              End Time
            </label>
            <Input
              id="emp-job-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="emp-job-workers"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Required Workers
            </label>
            <Input
              id="emp-job-workers"
              type="number"
              min={1}
              max={500}
              value={requiredWorkers}
              onChange={(e) => setRequiredWorkers(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="emp-job-hourly"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Hourly Rate (MYR)
            </label>
            <Input
              id="emp-job-hourly"
              type="number"
              min={0}
              step="0.5"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="emp-job-total"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Total / Daily Pay (MYR)
            </label>
            <Input
              id="emp-job-total"
              type="number"
              min={0}
              step="1"
              value={totalPayment}
              onChange={(e) => setTotalPayment(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="emp-job-dress"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Dress Code
            </label>
            <Input
              id="emp-job-dress"
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="emp-job-instructions"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Reporting Instructions
            </label>
            <Input
              id="emp-job-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => handleSubmit(false)}
          className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
        >
          {isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Draft
        </Button>

        <Button
          type="button"
          disabled={isSubmitting}
          onClick={() => handleSubmit(true)}
          className="h-11 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
        >
          {isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="mr-2 h-4 w-4" />
          )}
          Save &amp; Publish
        </Button>
      </div>
    </>
  );
}
