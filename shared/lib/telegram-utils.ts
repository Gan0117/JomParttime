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
  conflicts,
  scheduleChange,
  botPageUrl,
}: {
  extraction: ExternalJobExtractionResult | null;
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

  const timeRange =
    extraction.startTime && extraction.endTime
      ? `${extraction.startTime}–${extraction.endTime} MYT`
      : extraction.startTime ?? "Not detected";

  const payLine =
    extraction.hourlyRate !== null
      ? `${extraction.currency} ${extraction.hourlyRate}/hr`
      : extraction.totalPayment !== null
        ? `${extraction.currency} ${extraction.totalPayment} total`
        : "Not detected";

  const lines = [
    "📋 Shift Captured (Pending Confirmation)",
    `• Role: ${extraction.jobTitle ?? "Not detected"}`,
    `• Date: ${extraction.jobDate ?? "Not detected"}`,
    `• Time: ${timeRange}`,
    `• Venue: ${extraction.venue ?? "Not detected"}`,
    `• Pay: ${payLine}`,
  ];

  if (conflicts.length > 0) {
    const first = conflicts[0];
    lines.push(
      `⚠️ Conflict Warning: Overlaps with "${first.title}" (${first.source}).`
    );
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
