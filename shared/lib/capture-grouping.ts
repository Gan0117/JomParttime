import { hasTimeOverlap } from "@/shared/lib/calendar-math";
import type { JobCaptureDto } from "@/shared/validations/capture";

export interface CaptureGroupDto {
  groupKey: string;
  ids: string[];
  primary: JobCaptureDto;
  items: JobCaptureDto[];
  isMultiDay: boolean;
  dayCount: number;
  dateRangeLabel: string | null;
  timeRangeLabel: string | null;
}

export interface CaptureGroupConflictNotice {
  kind: "CONFIRMED_FCFS" | "PENDING_CHOICE";
  otherTitle: string;
  message: string;
}

export function getCapturedDateFromDto(capture: JobCaptureDto): string | null {
  if (capture.startAt) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(capture.startAt));
  }
  const data = capture.extractedData as Record<string, unknown> | undefined;
  const raw =
    (typeof data?.capturedDate === "string" && data.capturedDate) ||
    (typeof data?.jobDate === "string" && data.jobDate) ||
    null;
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
}

function formatCapturedDateWithWeekday(dateStr: string): string {
  return new Date(`${dateStr}T12:00:00+08:00`).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getBatchId(capture: JobCaptureDto): string | null {
  const data = capture.extractedData as Record<string, unknown> | undefined;
  const raw = data?.batchId;
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
}

function formatMytShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
  });
}

function formatMytFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMytTime12(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();
}

export function groupCapturesForDisplay(
  captures: JobCaptureDto[]
): CaptureGroupDto[] {
  const buckets: Array<{
    key: string;
    items: JobCaptureDto[];
    anchorCreatedMs: number;
    anchorText: string | null;
    anchorSource: string;
    anchorStatus: string;
    hasBatchId: boolean;
  }> = [];

  const batchMap = new Map<string, number>();

  for (const cap of captures) {
    const batchId = getBatchId(cap);
    const createdMs = new Date(cap.createdAt).getTime();

    if (batchId) {
      const existingIdx = batchMap.get(batchId);
      if (existingIdx !== undefined) {
        buckets[existingIdx].items.push(cap);
      } else {
        batchMap.set(batchId, buckets.length);
        buckets.push({
          key: `batch:${batchId}`,
          items: [cap],
          anchorCreatedMs: createdMs,
          anchorText: cap.originalText?.trim() || null,
          anchorSource: cap.source,
          anchorStatus: cap.commitmentStatus,
          hasBatchId: true,
        });
      }
      continue;
    }

    // Legacy fallback: group rows sharing non-empty originalText, source, status within 15s
    const text = cap.originalText?.trim() || null;
    let matchedIdx = -1;

    if (text) {
      matchedIdx = buckets.findIndex(
        (b) =>
          !b.hasBatchId &&
          b.anchorText === text &&
          b.anchorSource === cap.source &&
          b.anchorStatus === cap.commitmentStatus &&
          Math.abs(createdMs - b.anchorCreatedMs) <= 15_000
      );
    }

    if (matchedIdx !== -1) {
      buckets[matchedIdx].items.push(cap);
    } else {
      buckets.push({
        key: `single:${cap.id}`,
        items: [cap],
        anchorCreatedMs: createdMs,
        anchorText: text,
        anchorSource: cap.source,
        anchorStatus: cap.commitmentStatus,
        hasBatchId: false,
      });
    }
  }

  return buckets.map((bucket) => {
    const sorted = [...bucket.items].sort((a, b) => {
      if (a.startAt && b.startAt) {
        return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
      }
      if (a.startAt) return -1;
      if (b.startAt) return 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    const primary = sorted[0];
    const withStart = sorted.filter((c) => Boolean(c.startAt && c.endAt));

    let dateRangeLabel: string | null = null;
    if (withStart.length === 1 && withStart[0].startAt) {
      dateRangeLabel = formatMytFullDate(withStart[0].startAt);
    } else if (withStart.length > 1) {
      const firstStart = withStart[0].startAt!;
      const lastStart = withStart[withStart.length - 1].startAt!;
      const firstFull = formatMytFullDate(firstStart);
      const lastFull = formatMytFullDate(lastStart);
      if (firstFull === lastFull) {
        dateRangeLabel = firstFull;
      } else {
        dateRangeLabel = `${formatMytShortDate(firstStart)} – ${lastFull}`;
      }
    } else {
      const capturedDate = getCapturedDateFromDto(primary);
      if (capturedDate) {
        dateRangeLabel = `${formatCapturedDateWithWeekday(capturedDate)} · Time needed`;
      }
    }

    const timeRangeLabel =
      primary.startAt && primary.endAt
        ? `${formatMytTime12(primary.startAt)} – ${formatMytTime12(primary.endAt)} MYT`
        : null;

    return {
      groupKey: bucket.key,
      ids: sorted.map((c) => c.id),
      primary,
      items: sorted,
      isMultiDay: sorted.length > 1,
      dayCount: sorted.length,
      dateRangeLabel,
      timeRangeLabel,
    };
  });
}

function groupsOverlap(a: CaptureGroupDto, b: CaptureGroupDto): boolean {
  for (const itemA of a.items) {
    if (!itemA.startAt || !itemA.endAt) continue;
    const startA = new Date(itemA.startAt);
    const endA = new Date(itemA.endAt);
    for (const itemB of b.items) {
      if (!itemB.startAt || !itemB.endAt) continue;
      const startB = new Date(itemB.startAt);
      const endB = new Date(itemB.endAt);
      if (hasTimeOverlap(startA, endA, startB, endB)) {
        return true;
      }
    }
  }
  return false;
}

export function annotateCaptureGroupConflicts(
  groups: CaptureGroupDto[]
): Map<string, CaptureGroupConflictNotice> {
  const notices = new Map<string, CaptureGroupConflictNotice>();

  for (const group of groups) {
    const status = group.primary.commitmentStatus;
    if (status !== "PENDING_CONFIRMATION" && status !== "CONFLICTED") {
      continue;
    }

    const confirmedOther = groups.find(
      (other) =>
        other.groupKey !== group.groupKey &&
        other.primary.commitmentStatus === "CONFIRMED" &&
        groupsOverlap(group, other)
    );

    if (confirmedOther) {
      const otherTitle =
        confirmedOther.primary.jobTitle ?? "Confirmed Shift";
      notices.set(group.groupKey, {
        kind: "CONFIRMED_FCFS",
        otherTitle,
        message: `Conflicts with confirmed shift "${otherTitle}" (first-come-first-serve).`,
      });
      continue;
    }

    const pendingOther = groups.find(
      (other) =>
        other.groupKey !== group.groupKey &&
        other.primary.commitmentStatus === "PENDING_CONFIRMATION" &&
        groupsOverlap(group, other)
    );

    if (pendingOther) {
      const otherTitle = pendingOther.primary.jobTitle ?? "Pending Shift";
      notices.set(group.groupKey, {
        kind: "PENDING_CHOICE",
        otherTitle,
        message: `Overlaps with pending shift "${otherTitle}" — neither confirmed yet. Choose which one to confirm first.`,
      });
    }
  }

  return notices;
}
