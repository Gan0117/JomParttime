import "server-only";
import { AuthError, invalidateUserCache, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { averageRating, countEndorsements } from "@/shared/lib/review-rules";
import {
  countCategories,
  getPassportCompletion,
  redactPassportSections,
  sumVerifiedHours,
} from "@/shared/lib/passport-rules";
import { bucketByMonth, ratingDistribution } from "@/shared/lib/viz-math";
import type {
  MyPassportDto,
  PassportVisibilitySettings,
  PublicPassportDto,
  UpdatePassportSettingsInput,
} from "@/shared/validations/passport";

const HISTORY_LIMIT = 20;
const REVIEW_LIMIT = 6;
const NETWORK_LIMIT = 200;

export function publicPassportPath(token: string): string {
  return `/passport/public/${token}`;
}

interface PreloadedPassportProfile {
  headline: string | null;
  bio: string | null;
  skills: string[];
  languages: string[];
  passportShowSkills: boolean;
  passportShowReviews: boolean;
  passportShowHistory: boolean;
  createdAt: Date;
  user: { fullName: string; avatarUrl: string | null };
}

/**
 * Aggregates the passport from persisted records only (FR-08, §13.5):
 * shifts/hours from attendance with verificationStatus = VERIFIED, ratings and
 * endorsements from published EMPLOYER_TO_WORKER reviews.
 */
async function buildPassport(
  workerProfileId: string,
  preloadedProfile?: PreloadedPassportProfile
): Promise<PublicPassportDto> {
  const [profile, attendances, reviews] = await Promise.all([
    preloadedProfile
      ? Promise.resolve(preloadedProfile)
      : prisma.workerProfile.findUnique({
          where: { id: workerProfileId },
          relationLoadStrategy: "join",
          select: {
            headline: true,
            bio: true,
            skills: true,
            languages: true,
            passportShowSkills: true,
            passportShowReviews: true,
            passportShowHistory: true,
            createdAt: true,
            user: { select: { fullName: true, avatarUrl: true } },
          },
        }),
    prisma.attendance.findMany({
      where: { workerId: workerProfileId, verificationStatus: "VERIFIED" },
      relationLoadStrategy: "join",
      select: {
        verifiedHours: true,
        checkInAt: true,
        application: {
          select: {
            job: {
              select: {
                title: true,
                category: true,
                startAt: true,
                employer: { select: { companyName: true } },
              },
            },
          },
        },
      },
    }),
    prisma.review.findMany({
      where: { workerId: workerProfileId, direction: "EMPLOYER_TO_WORKER", isPublished: true },
      relationLoadStrategy: "join",
      orderBy: { createdAt: "desc" },
      select: {
        rating: true,
        tags: true,
        comment: true,
        application: {
          select: {
            job: { select: { title: true, startAt: true, employer: { select: { companyName: true } } } },
          },
        },
      },
    }),
  ]);

  if (!profile) throw new AuthError("NOT_FOUND", "Passport not found.", 404);

  const history = attendances
    .map((attendance) => ({
      jobTitle: attendance.application.job.title,
      companyName: attendance.application.job.employer.companyName,
      category: attendance.application.job.category,
      shiftDate: attendance.application.job.startAt.toISOString(),
      hours: attendance.verifiedHours === null ? null : Number(attendance.verifiedHours),
    }))
    .sort((a, b) => b.shiftDate.localeCompare(a.shiftDate));

  return {
    worker: {
      name: profile.user.fullName,
      headline: profile.headline,
      bio: profile.bio,
      avatarUrl: profile.user.avatarUrl,
      skills: profile.skills,
      languages: profile.languages,
      memberSince: profile.createdAt.toISOString(),
    },
    reputation: {
      averageRating: averageRating(reviews.map((review) => review.rating)),
      totalReviews: reviews.length,
      completedShifts: attendances.length,
      verifiedHours: sumVerifiedHours(history.map((item) => item.hours)),
    },
    endorsements: countEndorsements(reviews.map((review) => review.tags)),
    categories: countCategories(history.map((item) => item.category)),
    history: history.slice(0, HISTORY_LIMIT),
    recentReviews: reviews.slice(0, REVIEW_LIMIT).map((review) => ({
      rating: review.rating,
      tags: review.tags,
      comment: review.comment,
      jobTitle: review.application.job.title,
      companyName: review.application.job.employer.companyName,
      shiftDate: review.application.job.startAt.toISOString(),
    })),
    monthlyHours: bucketByMonth(
      history.map((item) => ({ date: new Date(item.shiftDate), value: item.hours ?? 0 })),
      new Date()
    ),
    ratingDistribution: ratingDistribution(reviews.map((review) => review.rating)),
    networkShifts: history.slice(0, NETWORK_LIMIT).map(({ jobTitle, companyName, category, hours }) => ({
      jobTitle,
      companyName,
      category,
      hours,
    })),
    visibility: {
      showSkills: profile.passportShowSkills,
      showReviews: profile.passportShowReviews,
      showHistory: profile.passportShowHistory,
    },
  };
}

function requireWorkerProfile(user: CurrentUser) {
  if (user.role !== "WORKER" || !user.workerProfile) {
    throw new AuthError("FORBIDDEN", "Only workers have a Work Passport.", 403);
  }
  return user.workerProfile;
}

export async function getMyPassport(user: CurrentUser): Promise<MyPassportDto> {
  const profile = requireWorkerProfile(user);
  const passport = await buildPassport(profile.id, {
    headline: profile.headline,
    bio: profile.bio,
    skills: profile.skills,
    languages: profile.languages,
    passportShowSkills: profile.passportShowSkills,
    passportShowReviews: profile.passportShowReviews,
    passportShowHistory: profile.passportShowHistory,
    createdAt: profile.createdAt,
    user: { fullName: user.fullName, avatarUrl: user.avatarUrl },
  });
  return {
    ...passport,
    token: profile.passportToken,
    isPublic: profile.isPassportPublic,
    publicPath: publicPassportPath(profile.passportToken),
    completion: getPassportCompletion({
      hasPhoto: Boolean(passport.worker.avatarUrl),
      headline: passport.worker.headline,
      bio: passport.worker.bio,
      skills: passport.worker.skills,
      languages: passport.worker.languages,
      completedShifts: passport.reputation.completedShifts,
      totalReviews: passport.reputation.totalReviews,
    }),
  };
}

export async function updatePassportSettings(
  user: CurrentUser,
  input: UpdatePassportSettingsInput
): Promise<{ isPublic: boolean; visibility: PassportVisibilitySettings }> {
  const profile = requireWorkerProfile(user);
  const updated = await prisma.workerProfile.update({
    where: { id: profile.id },
    data: {
      ...(input.isPassportPublic !== undefined ? { isPassportPublic: input.isPassportPublic } : {}),
      ...(input.showSkills !== undefined ? { passportShowSkills: input.showSkills } : {}),
      ...(input.showReviews !== undefined ? { passportShowReviews: input.showReviews } : {}),
      ...(input.showHistory !== undefined ? { passportShowHistory: input.showHistory } : {}),
    },
    select: {
      isPassportPublic: true,
      passportShowSkills: true,
      passportShowReviews: true,
      passportShowHistory: true,
    },
  });
  invalidateUserCache(user.email);
  return {
    isPublic: updated.isPassportPublic,
    visibility: {
      showSkills: updated.passportShowSkills,
      showReviews: updated.passportShowReviews,
      showHistory: updated.passportShowHistory,
    },
  };
}

/** Public lookup by opaque token. Private and unknown passports are indistinguishable (404). */
export async function getPublicPassport(token: string): Promise<PublicPassportDto> {
  const profile = await prisma.workerProfile.findUnique({
    where: { passportToken: token },
    relationLoadStrategy: "join",
    select: {
      id: true,
      isPassportPublic: true,
      headline: true,
      bio: true,
      skills: true,
      languages: true,
      passportShowSkills: true,
      passportShowReviews: true,
      passportShowHistory: true,
      createdAt: true,
      user: { select: { fullName: true, avatarUrl: true } },
    },
  });
  if (!profile || !profile.isPassportPublic) {
    throw new AuthError("NOT_FOUND", "This Work Passport is private or does not exist.", 404);
  }
  const passport = await buildPassport(profile.id, profile);
  return redactPassportSections(passport, passport.visibility);
}
