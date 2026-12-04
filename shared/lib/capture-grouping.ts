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
