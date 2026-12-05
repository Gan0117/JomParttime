"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  Clock,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import { resolvePayDisplay } from "@/shared/lib/pay-utils";
import type {
  ExternalJobExtractionResult,
  JobCaptureDto,
  JobCaptureSourceValue,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

interface ExtractionPreviewCardProps {
  source: JobCaptureSourceValue;
  originalText: string;
  extraction: ExternalJobExtractionResult | null;
  initialConflicts: ScheduleConflictItem[];
  onSaved: (
    captures: JobCaptureDto[],
    conflicts: ScheduleConflictItem[]
  ) => void;
  onDiscard: () => void;
}

export function ExtractionPreviewCard({
  source,
  originalText,
  extraction,
  initialConflicts,
  onSaved,
  onDiscard,
}: ExtractionPreviewCardProps) {
  const initialEndDate =
    extraction?.endDate ??
    (extraction?.jobDates && extraction.jobDates.length > 1
      ? extraction.jobDates[extraction.jobDates.length - 1]
      : "");

  const [jobTitle, setJobTitle] = useState(extraction?.jobTitle ?? "");
  const [companyName, setCompanyName] = useState(extraction?.companyName ?? "");
  const [venue, setVenue] = useState(extraction?.venue ?? "");
  const [jobDate, setJobDate] = useState(extraction?.jobDate ?? "");
  const [endDate, setEndDate] = useState(initialEndDate ?? "");
  const [startTime, setStartTime] = useState(extraction?.startTime ?? "");
  const [endTime, setEndTime] = useState(extraction?.endTime ?? "");
  const [hourlyRate, setHourlyRate] = useState(
    extraction?.hourlyRate !== null && extraction?.hourlyRate !== undefined
      ? String(extraction.hourlyRate)
      : ""
  );
  const [dressCode, setDressCode] = useState(extraction?.dressCode ?? "");
  const [reportingInstructions, setReportingInstructions] = useState(
    extraction?.reportingInstructions ?? ""
  );
  const [conflicts, setConflicts] =
    useState<ScheduleConflictItem[]>(initialConflicts);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const expandedDates = expandExtractedJobDates({
    jobDate: jobDate.trim() || null,
    endDate: endDate.trim() || null,
    jobDates:
      jobDate === (extraction?.jobDate ?? "") &&
      endDate === (initialEndDate ?? "")
        ? extraction?.jobDates
        : undefined,
  });

  const detectedPay = extraction
    ? resolvePayDisplay({
        hourlyRate: extraction.hourlyRate,
        totalPayment: extraction.totalPayment,
        payUnit: extraction.payUnit,
        currency: extraction.currency,
        originalText,
        shiftDays: expandedDates.length || 1,
      })
    : null;

  async function saveCapture(confirmNow: boolean) {
    setErrorMessage(null);

    const parsedRate =
      hourlyRate.trim().length > 0 ? Number(hourlyRate.trim()) : null;
    if (parsedRate !== null && (Number.isNaN(parsedRate) || parsedRate < 0)) {
      setErrorMessage("Hourly rate must be a valid positive number.");
      return;
    }

    if (confirmNow && (!jobDate || !startTime || !endTime)) {
      setErrorMessage(
        "Date, start time, and end time are required before confirming to your calendar."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        source,
        originalText: originalText.trim() || null,
        jobTitle: jobTitle.trim() || null,
        companyName: companyName.trim() || null,
        venue: venue.trim() || null,
        jobDate: jobDate.trim() || null,
        endDate: endDate.trim() || null,
        ...(expandedDates.length > 1 ? { jobDates: expandedDates } : {}),
        startTime: startTime.trim() || null,
        endTime: endTime.trim() || null,
        hourlyRate: parsedRate,
        dressCode: dressCode.trim() || null,
        reportingInstructions: reportingInstructions.trim() || null,
      };

      const { capture, captures } = await apiClient<{
        capture: JobCaptureDto;
        captures?: JobCaptureDto[];
      }>("/api/captures", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const createdList = captures && captures.length > 0 ? captures : [capture];

      if (!confirmNow) {
        onSaved(createdList, []);
        return;
      }

      const confirmedList: JobCaptureDto[] = [];
      const allConflicts: ScheduleConflictItem[] = [];

      for (const item of createdList) {
        const confirmed = await apiClient<{
          capture: JobCaptureDto;
          conflicts: ScheduleConflictItem[];
        }>(`/api/captures/${item.id}/confirm`, {
          method: "PATCH",
          body: JSON.stringify({
            jobTitle: payload.jobTitle,
            companyName: payload.companyName,
            venue: payload.venue,
            startTime: payload.startTime,
            endTime: payload.endTime,
            hourlyRate: payload.hourlyRate,
            dressCode: payload.dressCode,
            reportingInstructions: payload.reportingInstructions,
          }),
        });

        confirmedList.push(confirmed.capture);
        allConflicts.push(...confirmed.conflicts);
      }

      setConflicts(allConflicts);
      onSaved(confirmedList, allConflicts);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to save shift capture right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[20px] border border-[#c7d2fe] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c7d2fe] bg-[#eef2ff] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#4338ca]">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            {extraction
              ? "Extracted by ILMU AI — Review & Confirm"
              : "Manual Shift Capture — Review & Confirm"}
          </span>
        </div>
        {extraction && (
          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-[#4338ca]">
            Confidence {Math.round(extraction.confidence * 100)}%
          </span>
        )}
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {conflicts.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fee2e2] p-4 text-sm text-[#b91c1c]"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Schedule Conflict Detected</span>
            </div>
            <p className="mt-1 text-xs">
              This shift overlaps with an existing confirmed commitment. You can
              still save it as conflicted or adjust the time below.
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {conflicts.map((c) => (
                <li key={c.id} className="font-mono">
                  • {c.title} ({c.source}) —{" "}
                  {new Date(c.startAt).toLocaleString("en-MY", {
                    timeZone: "Asia/Kuala_Lumpur",
                  })}
                </li>
              ))}
            </ul>
          </div>
        )}

        {extraction &&
          (extraction.missingFields.length > 0 ||
            extraction.ambiguities.length > 0) && (
            <div className="rounded-xl border border-[#fde68a] bg-[#fef3c7] p-3.5 text-xs text-[#b45309]">
              {extraction.missingFields.length > 0 && (
                <p>
                  <strong>Missing fields:</strong>{" "}
                  {extraction.missingFields.join(", ")}
                </p>
              )}
              {extraction.ambiguities.length > 0 && (
                <p className="mt-1">
                  <strong>Clarifications needed:</strong>{" "}
                  {extraction.ambiguities.join(" · ")}
                </p>
              )}
              {(extraction.neededPax ||
                extraction.paymentTerm ||
                extraction.jobScope ||
                extraction.contactPerson ||
                extraction.contactInformation) && (
                <p className="mt-1 text-xs text-[#374151]">
                  {[
                    extraction.neededPax ? `Needed: ${extraction.neededPax} pax` : null,
                    extraction.paymentTerm ? `Payment: ${extraction.paymentTerm}` : null,
                    extraction.jobScope ? `Scope: ${extraction.jobScope}` : null,
                    extraction.contactPerson || extraction.contactInformation
                      ? `Contact: ${[extraction.contactPerson, extraction.contactInformation].filter(Boolean).join(" · ")}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </p>
              )}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cap-title"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Job / Role title
            </label>
            <Input
              id="cap-title"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="cap-company"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Company / PIC
            </label>
            <Input
              id="cap-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="cap-date"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Date (MYT)
            </label>
            <Input
              id="cap-date"
              type="date"
              value={jobDate}
              onChange={(e) => setJobDate(e.target.value)}
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="cap-end-date"
                className="block text-sm font-medium text-[#111827]"
              >
                End date (optional)
              </label>
              {expandedDates.length > 1 && (
                <span className="rounded-full bg-[#eef2ff] px-2 py-0.5 text-[11px] font-semibold text-[#4338ca]">
                  {expandedDates.length} shift days
                </span>
              )}
            </div>
            <Input
              id="cap-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="cap-start"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Start time (24h)
            </label>
            <Input
              id="cap-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="cap-end"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              End time (24h)
            </label>
            <Input
              id="cap-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cap-venue"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Venue
            </label>
            <Input
              id="cap-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="cap-rate"
                className="block text-sm font-medium text-[#111827]"
              >
                Hourly rate (MYR/hr)
              </label>
              {detectedPay && (
                <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4338ca]">
                  Detected: {detectedPay.label}
                </span>
              )}
            </div>
            <Input
              id="cap-rate"
              type="number"
              min={0}
              step="0.5"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cap-dress"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Dress code
            </label>
            <Input
              id="cap-dress"
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="cap-instructions"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Reporting instructions
            </label>
            <Textarea
              id="cap-instructions"
              rows={2}
              value={reportingInstructions}
              onChange={(e) => setReportingInstructions(e.target.value)}
              placeholder="Not detected — enter manually"
              className="rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            type="button"
            onClick={() => saveCapture(true)}
            disabled={isSubmitting}
            className="h-11 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CalendarCheck className="mr-2 h-4 w-4" />
            )}
            Confirm to Calendar
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => saveCapture(false)}
            disabled={isSubmitting}
            className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            <Clock className="mr-2 h-4 w-4 text-[#d97706]" />
            Save as Pending
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={onDiscard}
            disabled={isSubmitting}
            className="h-11 rounded-full px-4 text-sm text-[#6b7280]"
          >
            <X className="mr-1.5 h-4 w-4" />
            Discard
          </Button>
        </div>
      </div>
    </section>
  );
}
