import { z } from "zod";
import type { EndorsementCount } from "@/shared/lib/review-rules";
import type { CategoryCount, PassportCompletion } from "@/shared/lib/passport-rules";

/**
 * Public Work Passport schemas & DTOs (P2-T4).
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

export const updatePassportSettingsSchema = z.object({
  isPassportPublic: z.boolean(),
});

export type UpdatePassportSettingsInput = z.infer<typeof updatePassportSettingsSchema>;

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
}

export interface MyPassportDto extends PublicPassportDto {
  token: string;
  isPublic: boolean;
  publicPath: string;
  completion: PassportCompletion;
}
