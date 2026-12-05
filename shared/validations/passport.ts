import { z } from "zod";
import type { EndorsementCount } from "@/shared/lib/review-rules";
import type { CategoryCount, PassportCompletion } from "@/shared/lib/passport-rules";
import type { MonthBucket } from "@/shared/lib/viz-math";

/**
 * Public Work Passport schemas & DTOs (P2-T4).
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

export const updatePassportSettingsSchema = z
  .object({
    isPassportPublic: z.boolean().optional(),
    showSkills: z.boolean().optional(),
    showReviews: z.boolean().optional(),
    showHistory: z.boolean().optional(),
  })
  .refine(
    (val) =>
      val.isPassportPublic !== undefined ||
      val.showSkills !== undefined ||
      val.showReviews !== undefined ||
      val.showHistory !== undefined,
    { message: "At least one visibility setting is required." }
  );

export type UpdatePassportSettingsInput = z.infer<typeof updatePassportSettingsSchema>;

export interface PassportVisibilitySettings {
  showSkills: boolean;
  showReviews: boolean;
  showHistory: boolean;
}

export interface PassportHistoryItem {
  jobTitle: string;
  companyName: string;
  category: string | null;
  shiftDate: string;
  hours: number | null;
}

export interface PassportReviewItem {
  rating: number;
  tags: string[];
  comment: string | null;
  jobTitle: string;
  companyName: string;
  shiftDate: string;
}

/**
 * Strict allowlist of what may appear publicly. Never add email, phone, GPS,
 * attendance photos, body measurements or internal record IDs here.
 */
export interface PublicPassportDto {
  worker: {
    name: string;
    headline: string | null;
    bio: string | null;
    avatarUrl: string | null;
    skills: string[];
    languages: string[];
    memberSince: string;
  };
  reputation: {
    averageRating: number | null;
    totalReviews: number;
    completedShifts: number;
    verifiedHours: number;
  };
  endorsements: EndorsementCount[];
  categories: CategoryCount[];
  history: PassportHistoryItem[];
  recentReviews: PassportReviewItem[];
  /** Verified hours per month (MYT), last 6 months, oldest first. */
  monthlyHours: MonthBucket[];
  /** Published employer ratings per star, 5 → 1. */
  ratingDistribution: Array<{ stars: number; count: number }>;
  /** Every verified shift (public fields only) for the experience network. */
  networkShifts: Array<Pick<PassportHistoryItem, "jobTitle" | "companyName" | "category" | "hours">>;
  visibility: PassportVisibilitySettings;
}

export interface MyPassportDto extends PublicPassportDto {
  token: string;
  isPublic: boolean;
  publicPath: string;
  completion: PassportCompletion;
}
