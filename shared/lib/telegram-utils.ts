import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import { resolvePayDisplay } from "@/shared/lib/pay-utils";
import type {
  ExternalJobExtractionResult,
  ScheduleChangeDetectionResult,
  ScheduleConflictItem,
} from "@/shared/validations/capture";

export type TelegramCommand =
  | { type: "LINK"; token: string }
  | { type: "START_NO_TOKEN" }
  | { type: "UNLINK" }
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
      return { type: "LINK", token };
    }
    return { type: "START_NO_TOKEN" };
  }

  if (/^\/unlink(?:@[A-Za-z0-9_]+)?$/i.test(trimmed)) {
    return { type: "UNLINK" };
  }

  return { type: "MESSAGE", text: trimmed };
}

export function canUseTelegramInlineUrl(appUrl: string): boolean {
  return appUrl.trim().toLowerCase().startsWith("https://");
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
