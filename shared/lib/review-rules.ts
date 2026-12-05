/**
 * Pure review rules (P2-T3). No I/O — safe for tests, backend and frontend.
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */
import {
  PIC_TO_WORKER_ENDORSEMENT_TAGS,
  WORKER_TO_PIC_ENDORSEMENT_TAGS,
} from "@/shared/constants";

export type ReviewDirectionValue = "WORKER_TO_EMPLOYER" | "EMPLOYER_TO_WORKER";
export type ReviewModerationStatusValue = "NONE" | "PENDING" | "UPHELD" | "REMOVED";

/** FR-07.10: Only the recipient/subject of a published review may report it. */
export function canReportReview(params: {
  direction: ReviewDirectionValue;
  callerWorkerId?: string | null;
  callerEmployerId?: string | null;
  reviewWorkerId: string;
  reviewEmployerId: string;
  isPublished: boolean;
}): boolean {
  if (!params.isPublished) return false;
  if (params.direction === "EMPLOYER_TO_WORKER") {
    return Boolean(params.callerWorkerId && params.callerWorkerId === params.reviewWorkerId);
  }
  return Boolean(params.callerEmployerId && params.callerEmployerId === params.reviewEmployerId);
}

/** FR-07.11: Removed reviews are unpublished from Public Work Passport & averages; upheld stays public. */
export function resolveModerationOutcome(decision: "UPHELD" | "REMOVED"): {
  moderationStatus: "UPHELD" | "REMOVED";
  isPublished: boolean;
} {
  return decision === "REMOVED"
    ? { moderationStatus: "REMOVED", isPublished: false }
    : { moderationStatus: "UPHELD", isPublished: true };
}

/** AGENTS.md §9.1 / FR-07.1: reviews unlock once the shift is CHECKED_OUT or VERIFIED. */
export const REVIEW_UNLOCKED_STATUSES = ["CHECKED_OUT", "VERIFIED"] as const;

export function isReviewUnlocked(attendanceStatus: string | null | undefined): boolean {
  return (REVIEW_UNLOCKED_STATUSES as readonly string[]).includes(attendanceStatus ?? "");
}

export function directionForRole(role: "WORKER" | "EMPLOYER"): ReviewDirectionValue {
  return role === "WORKER" ? "WORKER_TO_EMPLOYER" : "EMPLOYER_TO_WORKER";
}

export function allowedTagsFor(direction: ReviewDirectionValue): readonly string[] {
  return direction === "EMPLOYER_TO_WORKER"
    ? PIC_TO_WORKER_ENDORSEMENT_TAGS
    : WORKER_TO_PIC_ENDORSEMENT_TAGS;
}

/** Returns tags that are not in the predefined list for this direction. */
export function findInvalidTags(direction: ReviewDirectionValue, tags: string[]): string[] {
  const allowed = allowedTagsFor(direction);
  return tags.filter((tag) => !allowed.includes(tag));
}

export interface EndorsementCount {
  tag: string;
  count: number;
}

/** Frequency count of endorsement tags, sorted by count desc then tag asc. */
export function countEndorsements(tagLists: string[][]): EndorsementCount[] {
  const counts = new Map<string, number>();
  for (const tags of tagLists) {
    for (const tag of new Set(tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Mean rating rounded to 1 decimal, or null when there are no ratings. */
export function averageRating(ratings: number[]): number | null {
  if (!ratings.length) return null;
  return Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10;
}
