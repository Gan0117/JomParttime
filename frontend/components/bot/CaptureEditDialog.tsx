"use client";

import { useState } from "react";
import { CalendarCheck, Loader2, Save } from "lucide-react";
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
import {
  getCapturedDateFromDto,
  type CaptureGroupDto,
} from "@/shared/lib/capture-grouping";
import type {
  JobCaptureDto,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

interface CaptureEditDialogProps {
  group: CaptureGroupDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (
    updatedCaptures: JobCaptureDto[],
    conflicts: ScheduleConflictItem[]
  ) => void;
}

function toMytDateInput(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function toMytTimeInput(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function CaptureEditDialog({
  group,
  open,
  onOpenChange,
  onUpdated,
}: CaptureEditDialogProps) {
  if (!group) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] border border-[#e5e7eb] bg-white sm:max-w-xl">
        <CaptureEditFormInner
          key={group.groupKey + group.primary.updatedAt}
          group={group}
          onOpenChange={onOpenChange}
          onUpdated={onUpdated}
        />
      </DialogContent>
    </Dialog>
  );
}

function CaptureEditFormInner({
  group,
  onOpenChange,
  onUpdated,
}: {
  group: CaptureGroupDto;
  onOpenChange: (open: boolean) => void;
  onUpdated: (
    updatedCaptures: JobCaptureDto[],
    conflicts: ScheduleConflictItem[]
  ) => void;
}) {
  const primary = group.primary;

  const [jobTitle, setJobTitle] = useState(primary.jobTitle ?? "");
  const [companyName, setCompanyName] = useState(primary.companyName ?? "");
  const [venue, setVenue] = useState(primary.venue ?? "");
  const [jobDate, setJobDate] = useState(
    toMytDateInput(primary.startAt) || getCapturedDateFromDto(primary) || ""
  );
  const [startTime, setStartTime] = useState(toMytTimeInput(primary.startAt));
  const [endTime, setEndTime] = useState(toMytTimeInput(primary.endAt));
  const [hourlyRate, setHourlyRate] = useState(
    primary.hourlyRate !== null ? String(primary.hourlyRate) : ""
  );
  const [dressCode, setDressCode] = useState(primary.dressCode ?? "");
  const [reportingInstructions, setReportingInstructions] = useState(
    primary.reportingInstructions ?? ""
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSave(confirmAfter: boolean) {
    setErrorMessage(null);

    const parsedRate =
      hourlyRate.trim().length > 0 ? Number(hourlyRate.trim()) : null;
    if (parsedRate !== null && (Number.isNaN(parsedRate) || parsedRate < 0)) {
      setErrorMessage("Hourly rate must be a valid positive number.");
      return;
    }

    if (
      confirmAfter &&
      ((!group.isMultiDay && !jobDate) || !startTime || !endTime)
    ) {
      setErrorMessage(
        "Date, start time, and end time are required before confirming."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiClient<{
        captures: JobCaptureDto[];
        conflicts: ScheduleConflictItem[];
      }>("/api/captures/batch", {
        method: "PATCH",
        body: JSON.stringify({
          ids: group.ids,
          action: confirmAfter ? "update_and_confirm" : "update",
          fields: {
            jobTitle: jobTitle.trim() || null,
            companyName: companyName.trim() || null,
            venue: venue.trim() || null,
            ...(!group.isMultiDay && jobDate.trim()
              ? { jobDate: jobDate.trim() }
              : {}),
            ...(startTime.trim() ? { startTime: startTime.trim() } : {}),
            ...(endTime.trim() ? { endTime: endTime.trim() } : {}),
            hourlyRate: parsedRate,
            dressCode: dressCode.trim() || null,
            reportingInstructions: reportingInstructions.trim() || null,
          },
        }),
      });

      if (confirmAfter) {
        if (result.conflicts.length > 0) {
          toast.warning(
            `Saved & confirmed ${result.captures.length} shift(s) with overlap warning.`
          );
        } else {
          toast.success(
            `Saved & confirmed ${result.captures.length} shift(s) to your calendar.`
          );
        }
      } else {
        toast.success("Shift details updated.");
      }

      onUpdated(result.captures, result.conflicts);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to update shift right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <DialogTitle className="font-heading text-lg font-bold text-[#09090b]">
            Edit Captured Shift
          </DialogTitle>
          {group.isMultiDay && (
            <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-semibold text-[#4338ca]">
              {group.dayCount} days ({group.dateRangeLabel})
            </span>
          )}
        </div>
        <DialogDescription className="text-sm text-[#6b7280]">
          Fix any missing or inaccurate AI-extracted fields below.
        </DialogDescription>
      </DialogHeader>

      {primary.originalText && (
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f4f5f7] p-3 text-xs text-[#374151]">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
            ORIGINAL MESSAGE ({primary.source})
          </p>
          <p className="whitespace-pre-wrap">{primary.originalText}</p>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
        >
          {errorMessage}
        </div>
      )}

      <div className="space-y-4 py-1">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-cap-title"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Job Title
            </label>
            <Input
              id="edit-cap-title"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g., Event Crew"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="edit-cap-company"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Company Name
            </label>
            <Input
              id="edit-cap-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-cap-venue"
            className="mb-1 block text-xs font-medium text-[#111827]"
          >
            Venue
          </label>
          <Input
            id="edit-cap-venue"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="e.g., Mid Valley Megamall"
            className="h-10 rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {!group.isMultiDay ? (
            <div>
              <label
                htmlFor="edit-cap-date"
                className="mb-1 block text-xs font-medium text-[#111827]"
              >
                Date (MYT)
              </label>
              <Input
                id="edit-cap-date"
                type="date"
                value={jobDate}
                onChange={(e) => setJobDate(e.target.value)}
                className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
              />
            </div>
          ) : (
            <div>
              <span className="mb-1 block text-xs font-medium text-[#111827]">
                Date Range
              </span>
              <div className="flex h-10 items-center rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 text-xs font-medium text-[#374151]">
                {group.dateRangeLabel ?? `${group.dayCount} days`}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="edit-cap-start"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Start Time
            </label>
            <Input
              id="edit-cap-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="edit-cap-end"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              End Time
            </label>
            <Input
              id="edit-cap-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-10 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-cap-rate"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Hourly Rate (MYR)
            </label>
            <Input
              id="edit-cap-rate"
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
              htmlFor="edit-cap-dress"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Dress Code
            </label>
            <Input
              id="edit-cap-dress"
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Optional"
              className="h-10 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-cap-instructions"
            className="mb-1 block text-xs font-medium text-[#111827]"
          >
            Reporting Instructions
          </label>
          <Textarea
            id="edit-cap-instructions"
            rows={2}
            value={reportingInstructions}
            onChange={(e) => setReportingInstructions(e.target.value)}
            placeholder="Optional"
            className="rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => handleSave(false)}
          className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
        >
          {isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Changes
        </Button>

        <Button
          type="button"
          disabled={isSubmitting}
          onClick={() => handleSave(true)}
          className="h-11 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
        >
          {isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CalendarCheck className="mr-2 h-4 w-4" />
          )}
          Save &amp; Confirm
        </Button>
      </div>
    </>
  );
}
