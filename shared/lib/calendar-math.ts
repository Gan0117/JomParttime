import type { CalendarEventDto } from "@/shared/validations/calendar";

/**
 * Half-open interval overlap check:
 * Two shifts overlap iff A.startAt < B.endAt AND B.startAt < A.endAt.
 * Adjacent shifts (e.g. 10:00-14:00 and 14:00-18:00) return false.
 */
export function hasTimeOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/**
 * Non-blocking buffer gap warning:
 * Returns true ONLY when two shifts do NOT directly overlap AND the gap
 * between them is strictly less than bufferMinutes (default 60 min).
 */
export function hasBufferGapWarning(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
  bufferMinutes = 60
): boolean {
  if (hasTimeOverlap(aStart, aEnd, bStart, bEnd)) {
    return false;
  }

  const bufferMs = bufferMinutes * 60 * 1000;
  const gapMs =
    aEnd.getTime() <= bStart.getTime()
      ? bStart.getTime() - aEnd.getTime()
      : aStart.getTime() - bEnd.getTime();

  return gapMs < bufferMs;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsUtcTimestamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

/**
 * Generates an RFC 5545 .ics calendar payload for confirmed worker shifts.
 */
export function buildIcsContent(
  events: Pick<
    CalendarEventDto,
    | "id"
    | "source"
    | "title"
    | "companyName"
    | "venue"
    | "startAt"
    | "endAt"
    | "hourlyRate"
    | "dressCode"
    | "instructions"
    | "status"
  >[],
  now = new Date()
): string {
  const dtStamp = formatIcsUtcTimestamp(now);
  const confirmedEvents = events.filter((e) => e.status === "CONFIRMED");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JomParttime//Shift Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:JomParttime Shifts",
    "X-WR-TIMEZONE:Asia/Kuala_Lumpur",
  ];

  for (const event of confirmedEvents) {
    const start = new Date(event.startAt);
    const end = new Date(event.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      continue;
    }

    const descriptionParts: string[] = [
      `Source: ${event.source === "MARKETPLACE" ? "JomParttime Marketplace" : "External Chat"}`,
    ];
    if (event.companyName) descriptionParts.push(`Company: ${event.companyName}`);
    if (event.hourlyRate !== null) {
      descriptionParts.push(`Rate: MYR ${event.hourlyRate}/hr`);
    }
    if (event.dressCode) descriptionParts.push(`Dress Code: ${event.dressCode}`);
    if (event.instructions) {
      descriptionParts.push(`Instructions: ${event.instructions}`);
    }

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeIcsText(event.id)}@jomparttime.my`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${formatIcsUtcTimestamp(start)}`);
    lines.push(`DTEND:${formatIcsUtcTimestamp(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    if (event.venue) {
      lines.push(`LOCATION:${escapeIcsText(event.venue)}`);
    }
    lines.push(
      `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`
    );
    lines.push("STATUS:CONFIRMED");
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
