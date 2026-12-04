"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Textarea } from "@/frontend/components/ui/textarea";
import { ExtractionPreviewCard } from "@/frontend/components/bot/ExtractionPreviewCard";
import { ScheduleDiffCard } from "@/frontend/components/bot/ScheduleDiffCard";
import {
  TelegramConnectCard,
  type TelegramStatusDto,
} from "@/frontend/components/bot/TelegramConnectCard";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import { cn } from "@/frontend/lib/utils";
import type {
  CommitmentStatusValue,
  ExternalJobExtractionResult,
  JobCaptureDto,
  JobCaptureSourceValue,
  ScheduleChangeDetectionResult,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

interface ChatCaptureInputProps {
  initialCaptures: JobCaptureDto[];
  initialTelegramStatus: TelegramStatusDto;
}

const SOURCE_OPTIONS: Array<{ value: JobCaptureSourceValue; label: string }> = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "TELEGRAM", label: "Telegram" },
  { value: "OTHER", label: "Other Chat" },
];

function StatusBadge({ status }: { status: CommitmentStatusValue }) {
  if (status === "CONFIRMED" || status === "COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
        {status}
      </span>
    );
  }
  if (status === "CONFLICTED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-xs font-medium text-[#b91c1c]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
        CONFLICTED
      </span>
    );
  }
  if (status === "CANCELLED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-medium text-[#6b7280]">
        CANCELLED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
      PENDING_CONFIRMATION
    </span>
  );
}

export function ChatCaptureInput({
  initialCaptures,
  initialTelegramStatus,
}: ChatCaptureInputProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [captures, setCaptures] = useState<JobCaptureDto[]>(initialCaptures);
  const [source, setSource] = useState<JobCaptureSourceValue>("WHATSAPP");
  const [originalText, setOriginalText] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [actionCaptureId, setActionCaptureId] = useState<string | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [extraction, setExtraction] =
    useState<ExternalJobExtractionResult | null>(null);
  const [scheduleChange, setScheduleChange] =
    useState<ScheduleChangeDetectionResult | null>(null);
  const [previewConflicts, setPreviewConflicts] = useState<
    ScheduleConflictItem[]
  >([]);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleExtract() {
    setErrorMessage(null);
    setBannerMessage(null);

    if (!originalText.trim() && !screenshot) {
      setErrorMessage(
        "Paste a WhatsApp/Telegram message or upload a chat screenshot first."
      );
      return;
    }

    setIsExtracting(true);
    try {
      const formData = new FormData();
      if (originalText.trim()) {
        formData.append("originalText", originalText.trim());
      }
      if (screenshot) {
        formData.append("file", screenshot);
      }

      const result = await apiClient<{
        extraction: ExternalJobExtractionResult;
        scheduleChange: ScheduleChangeDetectionResult;
        conflicts: ScheduleConflictItem[];
      }>("/api/ai/job-extraction", {
        method: "POST",
        body: formData,
      });

      setExtraction(result.extraction);
      setScheduleChange(result.scheduleChange);
      setPreviewConflicts(result.conflicts);
      setPreviewOpen(true);
    } catch (error) {
      if (error instanceof ApiClientError && error.code === "AI_UNAVAILABLE") {
        setBannerMessage(
          `${error.message} Opening manual shift capture below.`
        );
        setExtraction(null);
        setScheduleChange(null);
        setPreviewConflicts([]);
        setPreviewOpen(true);
      } else if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setBannerMessage(
          "ILMU AI is unavailable right now. Opening manual shift capture below."
        );
        setExtraction(null);
        setPreviewOpen(true);
      }
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleQuickConfirm(captureId: string) {
    setActionCaptureId(captureId);
    setErrorMessage(null);
    try {
      const result = await apiClient<{
        capture: JobCaptureDto;
        conflicts: ScheduleConflictItem[];
      }>(`/api/captures/${captureId}/confirm`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });

      setCaptures((prev) =>
        prev.map((c) => (c.id === captureId ? result.capture : c))
      );

      if (result.conflicts.length > 0) {
        setBannerMessage(
          `Confirmed with conflict warning: overlaps with ${result.conflicts[0].title}.`
        );
      } else {
        setBannerMessage("Shift confirmed on your unified calendar.");
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    } finally {
      setActionCaptureId(null);
    }
  }

  async function handleQuickCancel(captureId: string) {
    setActionCaptureId(captureId);
    setErrorMessage(null);
    try {
      const { capture } = await apiClient<{ capture: JobCaptureDto }>(
        `/api/captures/${captureId}/cancel`,
        { method: "PATCH" }
      );
      setCaptures((prev) =>
        prev.map((c) => (c.id === captureId ? capture : c))
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    } finally {
      setActionCaptureId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-[#6d6ce8]">
            <Sparkles className="h-3.5 w-3.5" />
            JomParttime Bot · ILMU AI
          </span>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
            External Shift Capture
          </h1>
          <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
            Paste WhatsApp or Telegram shift offers in English, BM, Manglish, or
            Chinese. Review &amp; confirm before adding to your calendar.
          </p>
        </div>

        <Link
          href="/calendar"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
        >
          <Calendar className="h-4 w-4 text-[#1d4ed8]" />
          View Calendar
        </Link>
      </div>

      <div className="space-y-6">
        <TelegramConnectCard initialStatus={initialTelegramStatus} />

        <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
          <div className="mb-4">
            <span className="mb-2 block text-sm font-medium text-[#111827]">
              Message source
            </span>
            <div className="flex flex-wrap gap-2">
              {SOURCE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSource(opt.value)}
                  className={cn(
                    "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                    source === opt.value
                      ? "border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]"
                      : "border-[#e5e7eb] bg-white text-[#374151] hover:border-[#d1d5db]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="bot-message"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Paste chat message
            </label>
            <Textarea
              id="bot-message"
              rows={4}
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              placeholder='e.g., "esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee, report at main entrance"'
              className="rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
            />
          </div>

          <div className="mt-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setScreenshot(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#d1d5db] bg-[#fafafa] px-4 py-2.5 text-sm text-[#374151] hover:border-[#6d6ce8] hover:bg-[#eef2ff]/40"
            >
              <Upload className="h-4 w-4 text-[#6d6ce8]" />
              <span>
                {screenshot
                  ? `Screenshot: ${screenshot.name}`
                  : "Optional: attach chat screenshot (JPG, PNG, WebP)"}
              </span>
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
            >
              {errorMessage}
            </div>
          )}

          {bannerMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#fde68a] bg-[#fef3c7] px-4 py-3 text-sm text-[#b45309]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{bannerMessage}</span>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button
              type="button"
              onClick={handleExtract}
              disabled={isExtracting}
              className="h-11 rounded-full bg-[#6d6ce8] px-5 text-sm font-semibold text-white hover:bg-[#5b5ad6]"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Extracting with ILMU AI...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Extract Shift with ILMU AI
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setExtraction(null);
                setScheduleChange(null);
                setPreviewConflicts([]);
                setPreviewOpen(true);
              }}
              className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
            >
              Enter Manually
            </Button>
          </div>
        </section>

        {scheduleChange && scheduleChange.changeDetected && (
          <ScheduleDiffCard
            scheduleChange={scheduleChange}
            onApplied={(updated, conflicts) => {
              setCaptures((prev) =>
                prev.map((c) => (c.id === updated.id ? updated : c))
              );
              setScheduleChange(null);
              setPreviewOpen(false);
              setBannerMessage(
                conflicts.length > 0
                  ? "Schedule updated with conflict warning."
                  : "Existing confirmed shift updated."
              );
            }}
            onKeepExisting={() => setScheduleChange(null)}
          />
        )}

        {previewOpen && (
          <ExtractionPreviewCard
            source={source}
            originalText={originalText}
            extraction={extraction}
            initialConflicts={previewConflicts}
            onSaved={(savedList, conflicts) => {
              setCaptures((prev) => [...savedList, ...prev]);
              setPreviewOpen(false);
              setExtraction(null);
              setOriginalText("");
              setScreenshot(null);
              const count = savedList.length;
              const isConfirmed =
                savedList[0]?.commitmentStatus === "CONFIRMED";
              setBannerMessage(
                conflicts.length > 0
                  ? `Saved ${count} shift${count > 1 ? "s" : ""} with schedule conflict warning.`
                  : isConfirmed
                    ? `Confirmed ${count} shift${count > 1 ? "s" : ""} added to your calendar.`
                    : `Saved ${count} shift${count > 1 ? "s" : ""} as pending confirmation.`
              );
            }}
            onDiscard={() => {
              setPreviewOpen(false);
              setExtraction(null);
            }}
          />
        )}

        <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
                CAPTURED SHIFTS
              </p>
              <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
                Recent External Captures ({captures.length})
              </h2>
            </div>
          </div>

          {captures.length === 0 ? (
            <div className="rounded-xl border border-[#f0f1f4] bg-[#fafafa] p-6 text-center text-sm text-[#6b7280]">
              <MessageSquare className="mx-auto h-6 w-6 text-[#9ca3af]" />
              <p className="mt-2">
                No external shifts captured yet. Paste a WhatsApp or Telegram
                message above to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {captures.map((cap) => (
                <div
                  key={cap.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e5e7eb] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-base font-semibold text-[#09090b]">
                        {cap.jobTitle ?? "Untitled External Shift"}
                      </span>
                      <StatusBadge status={cap.commitmentStatus} />
                      <span className="rounded-md bg-[#f3f4f6] px-2 py-0.5 font-mono text-[11px] text-[#374151]">
                        {cap.source}
                      </span>
                    </div>

                    <p className="text-sm text-[#374151]">
                      {cap.venue ?? "Venue not specified"}
                      {cap.hourlyRate !== null && (
                        <span className="ml-2 font-mono text-xs text-[#1d4ed8] tabular-nums">
                          RM{cap.hourlyRate}/hr
                        </span>
                      )}
                    </p>

                    {cap.startAt && cap.endAt && (
                      <p className="font-mono text-xs text-[#6b7280] tabular-nums">
                        {new Date(cap.startAt).toLocaleString("en-MY", {
                          timeZone: "Asia/Kuala_Lumpur",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}{" "}
                        –{" "}
                        {new Date(cap.endAt).toLocaleTimeString("en-MY", {
                          timeZone: "Asia/Kuala_Lumpur",
                          timeStyle: "short",
                        })}{" "}
                        MYT
                      </p>
                    )}
                  </div>

                  {cap.commitmentStatus !== "CANCELLED" && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {cap.commitmentStatus === "PENDING_CONFIRMATION" &&
                        cap.startAt &&
                        cap.endAt && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionCaptureId === cap.id}
                            onClick={() => handleQuickConfirm(cap.id)}
                            className="h-9 rounded-full bg-[#09090b] px-4 text-xs font-semibold text-white hover:bg-[#18181b]"
                          >
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                            Confirm
                          </Button>
                        )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionCaptureId === cap.id}
                        onClick={() => handleQuickCancel(cap.id)}
                        className="h-9 rounded-full border-[#e5e7eb] px-3.5 text-xs text-[#6b7280] hover:bg-[#f3f4f6]"
                      >
                        <XCircle className="mr-1.5 h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
