import { z } from "zod";
import {
  findInvalidTags,
  type ReviewDirectionValue,
  type ReviewModerationStatusValue,
} from "@/shared/lib/review-rules";

/**
 * Review validation schemas & DTOs (P2-T3).
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

export const reviewDirectionSchema = z.enum(["WORKER_TO_EMPLOYER", "EMPLOYER_TO_WORKER"]);

export const submitReviewSchema = z
  .object({
    attendanceId: z.string().trim().min(1, "Attendance is required."),
    direction: reviewDirectionSchema,
    rating: z
      .number()
      .int("Rating must be a whole number.")
      .min(1, "Rating must be between 1 and 5.")
      .max(5, "Rating must be between 1 and 5."),
    tags: z
      .array(z.string().trim())
      .max(8, "Pick at most 8 endorsement tags.")
      .default([])
      .transform((tags) => [...new Set(tags)]),
    comment: z
      .string()
      .trim()
      .max(500, "Comment must be at most 500 characters.")
      .transform((value) => (value.length ? value : null))
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    const invalid = findInvalidTags(data.direction, data.tags);
    if (invalid.length) {
      ctx.addIssue({
        code: "custom",
        path: ["tags"],
        message: `Unsupported endorsement tag: ${invalid.join(", ")}.`,
      });
    }
  });

export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;

export const reportReviewSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide at least 5 characters explaining the report.")
    .max(300, "Report reason must be at most 300 characters."),
});

export type ReportReviewInput = z.infer<typeof reportReviewSchema>;

export const moderateReviewSchema = z.object({
  decision: z.enum(["UPHELD", "REMOVED"]),
  note: z
    .string()
    .trim()
    .max(300, "Moderation note must be at most 300 characters.")
    .optional(),
});

export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;

export interface ReviewDto {
  id: string;
  direction: ReviewDirectionValue;
  rating: number;
  tags: string[];
  comment: string | null;
  createdAt: string;
  jobTitle: string;
  shiftDate: string;
  /** Company for worker-received reviews; worker first name for employer-received reviews. */
  counterpartName: string;
  moderationStatus: ReviewModerationStatusValue;
  reportedAt: string | null;
  reportReason: string | null;
}

export interface ModerationReviewItemDto {
  id: string;
  direction: ReviewDirectionValue;
  rating: number;
  tags: string[];
  comment: string | null;
  jobTitle: string;
  shiftDate: string;
  authorName: string;
  targetName: string;
  reportedAt: string;
  reportReason: string;
  moderationStatus: ReviewModerationStatusValue;
}

export type ReviewBlockReason =
  | "NOT_CHECKED_OUT"
  | "ALREADY_REVIEWED"
  | null;

export interface ReviewTaskDto {
  attendanceId: string;
  direction: ReviewDirectionValue;
  attendanceStatus: string;
  jobId: string;
  jobTitle: string;
  shiftStartAt: string;
  shiftEndAt: string;
  venue: string;
  /** Who is being reviewed. */
  counterpartName: string;
  eligible: boolean;
  blockReason: ReviewBlockReason;
  myReview: ReviewDto | null;
}

export interface ReviewEligibilityDto {
  attendanceId: string;
  direction: ReviewDirectionValue;
  eligible: boolean;
  blockReason: ReviewBlockReason;
  existingReview: ReviewDto | null;
}

export interface ReviewInboxDto {
  tasks: ReviewTaskDto[];
  received: ReviewDto[];
  summary: { toReview: number; given: number; received: number; averageReceived: number | null };
  isModerator: boolean;
}
