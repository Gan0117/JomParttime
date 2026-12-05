"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Pencil,
  Search,
  Sparkles,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { CaptureEditDialog } from "@/frontend/components/bot/CaptureEditDialog";
import { ExtractionPreviewCard } from "@/frontend/components/bot/ExtractionPreviewCard";
import { ScheduleDiffCard } from "@/frontend/components/bot/ScheduleDiffCard";
import {
  TelegramConnectCard,
  type TelegramStatusDto,
} from "@/frontend/components/bot/TelegramConnectCard";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import { cn } from "@/frontend/lib/utils";
import {
  annotateCaptureGroupConflicts,
  getCapturedDateFromDto,
  groupCapturesForDisplay,
  type CaptureGroupDto,
} from "@/shared/lib/capture-grouping";
import { resolvePayDisplay } from "@/shared/lib/pay-utils";
import type {
  CommitmentStatusValue,
  ExternalJobExtractionResult,
  JobCaptureDto,
  JobCaptureSourceValue,
  PayUnitValue,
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
  const [editingGroup, setEditingGroup] = useState<CaptureGroupDto | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [filterQuery, setFilterQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterSource, setFilterSource] = useState("ALL");
  const [filterMinWage, setFilterMinWage] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const groupedCaptures = useMemo(
    () => groupCapturesForDisplay(captures),
    [captures]
  );

  const conflictNotices = useMemo(
    () => annotateCaptureGroupConflicts(groupedCaptures),
    [groupedCaptures]
  );

  const hasActiveCaptureFilters = Boolean(
    filterQuery.trim() ||
      filterStatus !== "ALL" ||
      filterSource !== "ALL" ||
      filterMinWage.trim() ||
      filterDate.trim()
  );

  const filteredCaptures = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const minWageNum =
      filterMinWage.trim().length > 0 ? Number(filterMinWage.trim()) : null;

    return groupedCaptures.filter((group) => {
      const cap = group.primary;
      if (q) {
        const hay = [cap.jobTitle, cap.venue, cap.companyName]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterStatus !== "ALL" && cap.commitmentStatus !== filterStatus) {
        return false;
      }
      if (filterSource !== "ALL" && cap.source !== filterSource) {
        return false;
      }
      if (minWageNum !== null && !Number.isNaN(minWageNum) && minWageNum > 0) {
        const extracted = cap.extractedData as {
          totalPayment?: number | null;
          payUnit?: PayUnitValue | null;
        };
        const pay = resolvePayDisplay({
          hourlyRate: cap.hourlyRate,
          totalPayment: extracted?.totalPayment ?? null,
          payUnit: extracted?.payUnit ?? null,
          originalText: cap.originalText,
          shiftDays: group.dayCount,
        });
        if (!pay || pay.amount < minWageNum) return false;
      }
      if (filterDate.trim()) {
        const matchesDay = group.items.some(
          (item) => getCapturedDateFromDto(item) === filterDate.trim()
        );
        if (!matchesDay) return false;
      }
      return true;
    });
  }, [
    groupedCaptures,
    filterQuery,
    filterStatus,
    filterSource,
    filterMinWage,
    filterDate,
  ]);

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

  function mergeUpdatedCaptures(updatedList: JobCaptureDto[]) {
    const byId = new Map(updatedList.map((c) => [c.id, c]));
    setCaptures((prev) => prev.map((c) => byId.get(c.id) ?? c));
  }

  async function handleBatchConfirm(group: CaptureGroupDto) {
    const prevCaptures = captures;
    const idSet = new Set(group.ids);
    setActionCaptureId(group.groupKey);
    setErrorMessage(null);
    setCaptures((prev) =>
      prev.map((c) =>
        idSet.has(c.id) ? { ...c, commitmentStatus: "CONFIRMED" } : c
      )
    );
    try {
      const result = await apiClient<{
        captures: JobCaptureDto[];
        conflicts: ScheduleConflictItem[];
        autoDeclined?: Array<{ id: string; title: string }>;
        autoDeclinedIds?: string[];
      }>("/api/captures/batch", {
        method: "PATCH",
        body: JSON.stringify({
          ids: group.ids,
          action: "confirm",
        }),
      });

      const byId = new Map(result.captures.map((c) => [c.id, c]));
      const declinedSet = new Set(
        result.autoDeclinedIds ?? result.autoDeclined?.map((d) => d.id) ?? []
      );
      setCaptures((prev) =>
        prev.map((c) => {
          const updated = byId.get(c.id);
          if (updated) return updated;
          if (declinedSet.has(c.id)) {
            return { ...c, commitmentStatus: "CANCELLED" };
          }
          return c;
        })
      );

      if (result.autoDeclined && result.autoDeclined.length > 0) {
        const declinedTitles = Array.from(
          new Set(result.autoDeclined.map((d) => d.title))
        ).join(", ");
        const msg = `Shift confirmed! Automatically declined overlapping shift: ${declinedTitles}.`;
        setBannerMessage(msg);
        toast.success(msg);
      } else if (result.conflicts.length > 0) {
        const msg = `Confirmed ${result.captures.length} shift(s) with overlap warning (${result.conflicts[0].title}).`;
        setBannerMessage(msg);
        toast.warning(msg);
      } else {
        const msg = `Confirmed ${result.captures.length} shift(s) on your calendar.`;
        setBannerMessage(msg);
        toast.success(msg);
      }
    } catch (error) {
      setCaptures(prevCaptures);
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        toast.error(error.message);
      } else {
        toast.error("Unable to confirm shift right now.");
      }
    } finally {
      setActionCaptureId(null);
    }
  }

  async function handleBatchCancel(group: CaptureGroupDto) {
    const prevCaptures = captures;
    const idSet = new Set(group.ids);
    setActionCaptureId(group.groupKey);
    setErrorMessage(null);
    setCaptures((prev) =>
      prev.map((c) =>
        idSet.has(c.id) ? { ...c, commitmentStatus: "CANCELLED" } : c
      )
    );
    try {
      const result = await apiClient<{ captures: JobCaptureDto[] }>(
        "/api/captures/batch",
        {
          method: "PATCH",
          body: JSON.stringify({
            ids: group.ids,
            action: "cancel",
          }),
        }
      );
      mergeUpdatedCaptures(result.captures);
      toast.success("Shift capture cancelled.");
    } catch (error) {
      setCaptures(prevCaptures);
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        toast.error(error.message);
      } else {
        toast.error("Unable to cancel shift right now.");
      }
    } finally {
      setActionCaptureId(null);
    }
  }

  async function handleSingleCancel(captureId: string) {
    setActionCaptureId(captureId);
    setErrorMessage(null);
    try {
      const { capture } = await apiClient<{ capture: JobCaptureDto }>(
        `/api/captures/${captureId}/cancel`,
        { method: "PATCH" }
      );
      mergeUpdatedCaptures([capture]);
      toast.success("Day shift cancelled.");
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-[#4338ca]">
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
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
                CAPTURED SHIFTS
              </p>
              <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
                Recent External Captures ({groupedCaptures.length})
              </h2>
            </div>
            {groupedCaptures.length > 0 && (
              <p className="text-xs text-[#6b7280] tabular-nums">
                Showing {filteredCaptures.length} of {groupedCaptures.length} captures
              </p>
            )}
          </div>

          {groupedCaptures.length > 0 && (
            <div className="mb-4 grid grid-cols-1 gap-2 rounded-2xl border border-[#e5e7eb] bg-[#fafafa] p-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative sm:col-span-2 lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9ca3af]" />
                <Input
                  aria-label="Filter captures by keyword"
                  placeholder="Search title, venue or company"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  className="h-10 rounded-full border-[#e5e7eb] bg-white pl-9 text-xs"
                />
              </div>
              <select
                aria-label="Filter by status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-10 min-w-0 rounded-full border border-[#e5e7eb] bg-white px-3 text-xs text-[#111827]"
              >
                <option value="ALL">Status: All</option>
                <option value="PENDING_CONFIRMATION">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CONFLICTED">Conflicted</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <select
                aria-label="Filter by source"
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="h-10 min-w-0 rounded-full border border-[#e5e7eb] bg-white px-3 text-xs text-[#111827]"
              >
                <option value="ALL">Source: All</option>
                <option value="TELEGRAM">Telegram</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
              <Input
                aria-label="Minimum wage (RM)"
                type="number"
                min={0}
                inputMode="decimal"
                placeholder="Min RM"
                value={filterMinWage}
                onChange={(e) => setFilterMinWage(e.target.value)}
                className="h-10 min-w-0 rounded-full border-[#e5e7eb] bg-white px-3 text-xs"
              />
              <div className="flex gap-1.5">
                <Input
                  aria-label="Filter by date"
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-full border-[#e5e7eb] bg-white px-3 text-xs"
                />
                {hasActiveCaptureFilters && (
                  <button
                    type="button"
                    aria-label="Reset capture filters"
                    onClick={() => {
                      setFilterQuery("");
                      setFilterStatus("ALL");
                      setFilterSource("ALL");
                      setFilterMinWage("");
                      setFilterDate("");
                    }}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#6b7280] hover:bg-[#f3f4f6]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {groupedCaptures.length === 0 ? (
            <div className="rounded-xl border border-[#f0f1f4] bg-[#fafafa] p-6 text-center text-sm text-[#6b7280]">
              <MessageSquare className="mx-auto h-6 w-6 text-[#9ca3af]" />
              <p className="mt-2">
                No external shifts captured yet. Paste a WhatsApp or Telegram
                message above to get started.
              </p>
            </div>
          ) : filteredCaptures.length === 0 ? (
            <div className="rounded-xl border border-[#f0f1f4] bg-[#fafafa] p-6 text-center text-sm text-[#6b7280]">
              <p>No captured shifts match your current filters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCaptures.map((group) => {
                const cap = group.primary;
                const extracted = cap.extractedData as {
                  totalPayment?: number | null;
                  payUnit?: PayUnitValue | null;
                  neededPax?: number | null;
                  paymentTerm?: string | null;
                  jobScope?: string | null;
                  contactPerson?: string | null;
                  contactInformation?: string | null;
                };
                const conflictNotice = conflictNotices.get(group.groupKey);
                const extraParts = [
                  cap.dressCode ? `Dress: ${cap.dressCode}` : null,
                  extracted?.neededPax ? `Pax: ${extracted.neededPax}` : null,
                  extracted?.paymentTerm ? `Payment: ${extracted.paymentTerm}` : null,
                  extracted?.jobScope ? `Scope: ${extracted.jobScope}` : null,
                  extracted?.contactPerson || extracted?.contactInformation
                    ? `Contact: ${[extracted.contactPerson, extracted.contactInformation].filter(Boolean).join(" · ")}`
                    : null,
                ].filter(Boolean);
                const payDisplay = resolvePayDisplay({
                  hourlyRate: cap.hourlyRate,
                  totalPayment: extracted?.totalPayment ?? null,
                  payUnit: extracted?.payUnit ?? null,
                  originalText: cap.originalText,
                  shiftDays: group.dayCount,
                });
                const hasConfirmedConflict =
                  conflictNotice?.kind === "CONFIRMED_FCFS";
                const hasPendingConflict =
                  conflictNotice?.kind === "PENDING_CHOICE";
                const canConfirmGroup =
                  cap.commitmentStatus === "PENDING_CONFIRMATION" &&
                  !hasConfirmedConflict &&
                  group.items.every((item) => Boolean(item.startAt && item.endAt));
                const isExpanded = Boolean(expandedGroups[group.groupKey]);

                return (
                  <div
                    key={group.groupKey}
                    className="rounded-2xl border border-[#e5e7eb] p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-base font-semibold text-[#09090b]">
                            {cap.jobTitle ?? "Untitled External Shift"}
                          </span>
                          <StatusBadge status={cap.commitmentStatus} />
                          <span className="rounded-md bg-[#f3f4f6] px-2 py-0.5 font-mono text-[11px] text-[#374151]">
                            {cap.source}
                          </span>
                          {group.isMultiDay && (
                            <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#4338ca]">
                              {group.dayCount} days
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-[#374151]">
                          {cap.venue ?? "Venue not specified"}
                          {payDisplay && (
                            <span className="ml-2 font-mono text-xs text-[#1d4ed8] tabular-nums">
                              {payDisplay.label}
                            </span>
                          )}
                        </p>

                        {(group.dateRangeLabel || group.timeRangeLabel) ? (
                          <p className="font-mono text-xs text-[#6b7280] tabular-nums">
                            {[group.dateRangeLabel, group.timeRangeLabel]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        ) : (
                          <p className="font-mono text-xs text-[#b45309]">
                            Date missing · Edit to add date &amp; time
                          </p>
                        )}

                        {extraParts.length > 0 && (
                          <p className="text-xs text-[#4b5563]">
                            {extraParts.join(" · ")}
                          </p>
                        )}

                        {conflictNotice && (
                          <p
                            className={cn(
                              "mt-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium",
                              hasConfirmedConflict
                                ? "border-[#fecaca] bg-[#fee2e2] text-[#b91c1c]"
                                : "border-[#fde68a] bg-[#fef3c7] text-[#b45309]"
                            )}
                          >
                            {hasConfirmedConflict
                              ? `Already booked: conflicts with confirmed shift "${conflictNotice.otherTitle}" (first-come-first-serve). Edit time or cancel.`
                              : `Overlaps with "${conflictNotice.otherTitle}" — choose one. Confirming this shift will automatically decline the overlapping offer.`}
                          </p>
                        )}
                      </div>

                      {cap.commitmentStatus !== "CANCELLED" && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {canConfirmGroup && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionCaptureId === group.groupKey}
                              onClick={() => handleBatchConfirm(group)}
                              className="h-9 rounded-full bg-[#09090b] px-4 text-xs font-semibold text-white hover:bg-[#18181b]"
                            >
                              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                              {hasPendingConflict
                                ? group.isMultiDay
                                  ? `Accept (${group.dayCount} days)`
                                  : "Accept This Shift"
                                : group.isMultiDay
                                  ? `Confirm (${group.dayCount} days)`
                                  : "Confirm"}
                            </Button>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actionCaptureId === group.groupKey}
                            onClick={() => setEditingGroup(group)}
                            className="h-9 rounded-full border-[#e5e7eb] px-3.5 text-xs font-medium text-[#111827] hover:bg-[#f3f4f6]"
                          >
                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                            Edit
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actionCaptureId === group.groupKey}
                            onClick={() => handleBatchCancel(group)}
                            className="h-9 rounded-full border-[#e5e7eb] px-3.5 text-xs text-[#6b7280] hover:bg-[#f3f4f6]"
                          >
                            <XCircle className="mr-1.5 h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>

                    {group.isMultiDay && (
                      <div className="mt-3 border-t border-[#f0f1f4] pt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGroups((prev) => ({
                              ...prev,
                              [group.groupKey]: !isExpanded,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6b7280] hover:text-[#111827]"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          {isExpanded
                            ? `Hide ${group.dayCount} individual days`
                            : `Show ${group.dayCount} individual days`}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 space-y-1.5">
                            {group.items.map((dayItem) => (
                              <div
                                key={dayItem.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0f1f4] bg-[#fafafa] px-3 py-2 text-xs"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[#111827] tabular-nums">
                                    {dayItem.startAt
                                      ? new Date(
                                          dayItem.startAt
                                        ).toLocaleDateString("en-MY", {
                                          timeZone: "Asia/Kuala_Lumpur",
                                          weekday: "short",
                                          day: "numeric",
                                          month: "short",
                                        })
                                      : "Date missing"}
                                  </span>
                                  <StatusBadge
                                    status={dayItem.commitmentStatus}
                                  />
                                </div>
                                {dayItem.commitmentStatus !== "CANCELLED" && (
                                  <button
                                    type="button"
                                    disabled={actionCaptureId === dayItem.id}
                                    onClick={() =>
                                      handleSingleCancel(dayItem.id)
                                    }
                                    className="text-xs text-[#6b7280] hover:text-[#dc2626]"
                                  >
                                    Cancel day
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <CaptureEditDialog
        group={editingGroup}
        open={Boolean(editingGroup)}
        onOpenChange={(open) => {
          if (!open) setEditingGroup(null);
        }}
        onUpdated={(updatedList, conflicts) => {
          mergeUpdatedCaptures(updatedList);
          if (conflicts.length > 0) {
            setBannerMessage(
              `Updated with schedule conflict warning (${conflicts[0].title}).`
            );
          }
        }}
      />
    </div>
  );
}
