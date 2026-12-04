import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import { resolvePayDisplay } from "@/shared/lib/pay-utils";
import type {
  ExternalJobExtractionResult,
  ScheduleChangeDetectionResult,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

export type TelegramCommand =
  | { type: "LINK_EMPLOYER"; employerProfileId: string }
  | { type: "LINK"; token: string }
  | { type: "START_NO_TOKEN" }
  | { type: "UNLINK" }
  | { type: "ROSTER" }
  | { type: "MESSAGE"; text: string };

export function parseTelegramCommand(rawText: string): TelegramCommand {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { type: "MESSAGE", text: "" };
  }

  const startOrLinkMatch = trimmed.match(
    /^\/(?:start|link)(?:@[A-Za-z0-9_]+)?(?:\s+(\S+))?$/i
  );
  if (startOrLinkMatch) {
    const token = startOrLinkMatch[1]?.trim();
    if (token) {
      if (token.startsWith("emp_") && token.length > 4) {
        return {
          type: "LINK_EMPLOYER",
          employerProfileId: token.slice(4),
        };
      }
      return { type: "LINK", token };
    }
    return { type: "START_NO_TOKEN" };
  }

  if (/^\/unlink(?:@[A-Za-z0-9_]+)?$/i.test(trimmed)) {
    return { type: "UNLINK" };
  }

  if (/^\/(?:roster|shifts)(?:@[A-Za-z0-9_]+)?$/i.test(trimmed)) {
    return { type: "ROSTER" };
  }

  return { type: "MESSAGE", text: trimmed };
}

export function canUseTelegramInlineUrl(appUrl: string): boolean {
  return appUrl.trim().toLowerCase().startsWith("https://");
}

export function parseRequiredWorkersFromText(text?: string | null): number {
  const raw = text?.trim();
  if (!raw) return 1;

  const match = raw.match(
    /(?:need|looking\s+for|require|hiring|cari|nak)\s+(\d{1,3})\s*(?:pax|crew|staff|workers?|promoters?|ushers?|orang|people)?\b|\b(\d{1,3})\s*(?:pax|crew|workers?|promoters?|ushers?|orang)\b/i
  );
  const numStr = match?.[1] ?? match?.[2];
  if (!numStr) return 1;

  const num = Number(numStr);
  if (!Number.isInteger(num) || num < 1) return 1;
  return Math.min(num, 500);
}

export function formatTelegramCaptureReply({
  extraction,
  dates: explicitDates,
  originalText,
  conflicts,
  scheduleChange,
  botPageUrl,
}: {
  extraction: ExternalJobExtractionResult | null;
  dates?: string[];
  originalText?: string | null;
  conflicts: ScheduleConflictItem[];
  scheduleChange: ScheduleChangeDetectionResult | null;
  botPageUrl: string;
}): string {
  if (!extraction) {
    const lines = [
      "📝 Shift message saved as Pending Confirmation.",
      "ILMU AI could not parse this message automatically. Please review and fill in the details in JomParttime.",
    ];
    if (!canUseTelegramInlineUrl(botPageUrl)) {
      lines.push(`Review here: ${botPageUrl}`);
    }
    return lines.join("\n\n");
  }

  const dates = explicitDates ?? expandExtractedJobDates(extraction);
  const isMultiDay = dates.length > 1;

  const baseTimeRange =
    extraction.startTime && extraction.endTime
      ? `${extraction.startTime}–${extraction.endTime} MYT`
      : extraction.startTime ?? "Not detected";

  const payResolved = resolvePayDisplay({
    hourlyRate: extraction.hourlyRate,
    totalPayment: extraction.totalPayment,
    payUnit: extraction.payUnit,
    currency: extraction.currency,
    originalText,
    shiftDays: dates.length || 1,
  });
  const payLine = payResolved ? payResolved.label : "Not detected";

  const lines = isMultiDay
    ? [
        `💼 ${dates.length} Shifts Captured (Pending Confirmation)`,
        `• Role: ${extraction.jobTitle ?? "Not detected"}`,
        `• Dates: ${dates[0]} to ${dates[dates.length - 1]} (${dates.length} days)`,
        `• Time: ${baseTimeRange}${extraction.startTime && extraction.endTime ? " (daily)" : ""}`,
        `• Venue: ${extraction.venue ?? "Not detected"}`,
        `• Pay: ${payLine}`,
      ]
    : [
        "📋 Shift Captured (Pending Confirmation)",
        `• Role: ${extraction.jobTitle ?? "Not detected"}`,
        `• Date: ${dates[0] ?? extraction.jobDate ?? "Not detected"}`,
        `• Time: ${baseTimeRange}`,
        `• Venue: ${extraction.venue ?? "Not detected"}`,
        `• Pay: ${payLine}`,
      ];

  if (conflicts.length > 0) {
    if (isMultiDay) {
      const conflictDays = conflicts
        .map((c) => {
          const day = c.startAt.slice(0, 10);
          return `${day} (${c.title})`;
        })
        .slice(0, 4)
        .join(", ");
      lines.push(`⚠️ Conflict Warning: Overlaps on ${conflictDays}.`);
    } else {
      const first = conflicts[0];
      lines.push(
        `⚠️ Conflict Warning: Overlaps with "${first.title}" (${first.source}).`
      );
    }
  }

  if (scheduleChange?.changeDetected) {
    lines.push(
      `🔄 Schedule Change (${scheduleChange.changeType}) detected against an existing confirmed shift.`
    );
  }

  lines.push("Nothing is added to your calendar until you confirm.");

  if (!canUseTelegramInlineUrl(botPageUrl)) {
    lines.push(`Review & Confirm: ${botPageUrl}`);
  }

  return lines.join("\n");
}

export function formatEmployerDraftReply({
  jobCount,
  title,
  dates,
  startTime,
  endTime,
  venue,
  payLabel,
  requiredWorkers,
  defaultedDateTime,
  botPageUrl,
}: {
  jobCount: number;
  title: string;
  dates: string[];
  startTime: string;
  endTime: string;
  venue: string;
  payLabel: string | null;
  requiredWorkers: number;
  defaultedDateTime: boolean;
  botPageUrl: string;
}): string {
  const dateLine =
    dates.length > 1
      ? `${dates[0]} to ${dates[dates.length - 1]} (${dates.length} days)`
      : dates[0] ?? "Defaulted";

  const lines = [
    `📝 Draft Shift${jobCount > 1 ? "s" : ""} Created (${jobCount}) — Pending Employer Approval`,
    `• Role: ${title}`,
    `• Date${dates.length > 1 ? "s" : ""}: ${dateLine}`,
    `• Time: ${startTime}–${endTime} MYT${dates.length > 1 ? " (daily)" : ""}`,
    `• Venue: ${venue}`,
    `• Pay: ${payLabel ?? "Not specified"}`,
    `• Crew Needed: ${requiredWorkers} pax`,
    `• Status: DRAFT (not published to marketplace yet)`,
  ];

  if (defaultedDateTime) {
    lines.push("⚠️ Date/time defaulted — please edit before publishing.");
  }

  if (!canUseTelegramInlineUrl(botPageUrl)) {
    lines.push(`Review, Edit & Publish: ${botPageUrl}`);
  }

  return lines.join("\n");
}

export function formatEmployerRosterReply(
  jobs: Array<{
    title: string;
    venue: string;
    startAt: Date;
    endAt: Date;
    hourlyRate: number | null;
    totalPayment: number | null;
    currency: string;
    status: string;
    confirmedWorkers: Array<{ workerName: string; attendanceStatus: string }>;
  }>
): string {
  if (jobs.length === 0) {
    return "📋 No upcoming OPEN or DRAFT shifts found.";
  }

  const sections = jobs.map((job, idx) => {
    const dateStr = job.startAt.toLocaleDateString("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      day: "numeric",
      month: "short",
    });
    const startStr = job.startAt.toLocaleTimeString("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const endStr = job.endAt.toLocaleTimeString("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const payStr =
      job.hourlyRate !== null
        ? `${job.currency} ${job.hourlyRate}/hr`
        : job.totalPayment !== null
          ? `${job.currency} ${job.totalPayment}`
          : "Pay TBD";

    const workerLines =
      job.confirmedWorkers.length > 0
        ? job.confirmedWorkers
            .map((w) => `  • ${w.workerName} (${w.attendanceStatus})`)
            .join("\n")
        : "  • No confirmed workers yet";

    return [
      `${idx + 1}. [${job.status}] ${job.title}`,
      `   ${dateStr} · ${startStr}–${endStr} MYT · ${job.venue} · ${payStr}`,
      workerLines,
    ].join("\n");
  });

  return `📋 Upcoming Shifts & Crew Roster\n\n${sections.join("\n\n")}`;
}
