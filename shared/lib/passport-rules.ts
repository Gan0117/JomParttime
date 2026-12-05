import type {
  PassportVisibilitySettings,
  PublicPassportDto,
} from "@/shared/validations/passport";

/**
 * Pure Public Work Passport rules (P2-T4). No I/O — safe for tests, backend and frontend.
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

/** Sum of verified hours (nulls ignored), rounded to 1 decimal. */
export function sumVerifiedHours(hours: Array<number | null | undefined>): number {
  const total = hours.reduce<number>((sum, value) => sum + (typeof value === "number" && value > 0 ? value : 0), 0);
  return Math.round(total * 10) / 10;
}

export interface CategoryCount {
  category: string;
  count: number;
}

/** Experience categories from verified shifts, most frequent first. Missing categories are grouped as "General". */
export function countCategories(categories: Array<string | null | undefined>): CategoryCount[] {
  const counts = new Map<string, number>();
  for (const raw of categories) {
    const category = raw?.trim() || "General";
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

export interface PassportCompletionInput {
  hasPhoto: boolean;
  headline: string | null;
  bio: string | null;
  skills: string[];
  languages: string[];
  completedShifts: number;
  totalReviews: number;
}

export interface PassportCompletionItem {
  key: string;
  label: string;
  done: boolean;
}

export interface PassportCompletion {
  percent: number;
  items: PassportCompletionItem[];
}

/** Checklist that drives the "passport completion" meter on the worker dashboard and /passport. */
export function getPassportCompletion(input: PassportCompletionInput): PassportCompletion {
  const items: PassportCompletionItem[] = [
    { key: "photo", label: "Add a profile photo", done: input.hasPhoto },
    { key: "headline", label: "Write a professional headline", done: Boolean(input.headline?.trim()) },
    { key: "bio", label: "Add a short introduction", done: Boolean(input.bio?.trim()) },
    { key: "skills", label: "List at least one skill", done: input.skills.length > 0 },
    { key: "languages", label: "List the languages you speak", done: input.languages.length > 0 },
    { key: "shift", label: "Complete your first verified shift", done: input.completedShifts > 0 },
    { key: "review", label: "Receive your first employer review", done: input.totalReviews > 0 },
  ];
  const done = items.filter((item) => item.done).length;
  return { percent: Math.round((done / items.length) * 100), items };
}

/**
 * Server-side redaction of hidden public passport sections (FR-08.8).
 * Keeps top-level reputation metrics intact while stripping hidden section arrays.
 */
export function redactPassportSections(
  passport: PublicPassportDto,
  visibility: PassportVisibilitySettings
): PublicPassportDto {
  return {
    ...passport,
    worker: visibility.showSkills
      ? passport.worker
      : {
          ...passport.worker,
          skills: [],
          languages: [],
        },
    endorsements: visibility.showReviews ? passport.endorsements : [],
    recentReviews: visibility.showReviews ? passport.recentReviews : [],
    ratingDistribution: visibility.showReviews ? passport.ratingDistribution : [],
    history: visibility.showHistory ? passport.history : [],
    monthlyHours: visibility.showHistory ? passport.monthlyHours : [],
    networkShifts: visibility.showHistory ? passport.networkShifts : [],
    categories: visibility.showHistory ? passport.categories : [],
    visibility: {
      showSkills: visibility.showSkills,
      showReviews: visibility.showReviews,
      showHistory: visibility.showHistory,
    },
  };
}
