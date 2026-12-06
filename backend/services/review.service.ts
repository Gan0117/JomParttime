import "server-only";
import { Prisma } from "@prisma/client";
import { AuthError, isModerator, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  averageRating,
  canReportReview,
  directionForRole,
  isReviewUnlocked,
  resolveModerationOutcome,
  type ReviewDirectionValue,
} from "@/shared/lib/review-rules";
import type {
  ModerateReviewInput,
  ModerationReviewItemDto,
  ReportReviewInput,
  ReviewBlockReason,
  ReviewDto,
  ReviewEligibilityDto,
  ReviewInboxDto,
  ReviewTaskDto,
  SubmitReviewInput,
} from "@/shared/validations/review";

export const reviewInclude = {
  application: {
    include: {
      job: { select: { title: true, startAt: true, employer: { select: { companyName: true } } } },
    },
  },
  worker: { include: { user: { select: { fullName: true } } } },
} satisfies Prisma.ReviewInclude;

type ReviewWithContext = Prisma.ReviewGetPayload<{ include: typeof reviewInclude }>;

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export function toReviewDto(review: ReviewWithContext): ReviewDto {
  return {
    id: review.id,
    direction: review.direction,
    rating: review.rating,
    tags: review.tags,
    comment: review.comment,
    createdAt: review.createdAt.toISOString(),
    jobTitle: review.application.job.title,
    shiftDate: review.application.job.startAt.toISOString(),
    counterpartName:
      review.direction === "EMPLOYER_TO_WORKER"
        ? review.application.job.employer.companyName
        : firstName(review.worker.user.fullName),
    moderationStatus: review.moderationStatus,
    reportedAt: review.reportedAt ? review.reportedAt.toISOString() : null,
    reportReason: review.reportReason ?? null,
  };
}

/** Loads an attendance and resolves the caller's review direction, or throws. */
async function loadAttendanceForReviewer(user: CurrentUser, attendanceId: string) {
  const attendance = await prisma.attendance.findUnique({
    where: { id: attendanceId },
    include: {
      application: {
        include: {
          job: { select: { id: true, title: true, employerId: true, startAt: true, endAt: true, venue: true } },
        },
      },
    },
  });
  if (!attendance) throw new AuthError("NOT_FOUND", "Shift record not found.", 404);

  let direction: ReviewDirectionValue;
  if (user.role === "WORKER") {
    if (!user.workerProfile || attendance.workerId !== user.workerProfile.id) {
      throw new AuthError("FORBIDDEN", "You can only review shifts you worked.", 403);
    }
    direction = "WORKER_TO_EMPLOYER";
  } else {
    if (!user.employerProfile || attendance.application.job.employerId !== user.employerProfile.id) {
      throw new AuthError("FORBIDDEN", "You can only review workers on your own jobs.", 403);
    }
    direction = "EMPLOYER_TO_WORKER";
  }
  return { attendance, direction };
}

function blockReasonFor(status: string, alreadyReviewed: boolean): ReviewBlockReason {
  if (alreadyReviewed) return "ALREADY_REVIEWED";
  if (!isReviewUnlocked(status)) return "NOT_CHECKED_OUT";
  return null;
}

export async function getReviewEligibility(
  user: CurrentUser,
  attendanceId: string
): Promise<ReviewEligibilityDto> {
  const { attendance, direction } = await loadAttendanceForReviewer(user, attendanceId);
  const existing = await prisma.review.findUnique({
    where: { attendanceId_direction: { attendanceId, direction } },
    include: reviewInclude,
  });
  const blockReason = blockReasonFor(attendance.status, Boolean(existing));
  return {
    attendanceId,
    direction,
    eligible: blockReason === null,
    blockReason,
    existingReview: existing ? toReviewDto(existing) : null,
  };
}

export async function submitReview(user: CurrentUser, input: SubmitReviewInput): Promise<ReviewDto> {
  if (input.direction !== directionForRole(user.role)) {
    throw new AuthError("FORBIDDEN", "Review direction does not match your role.", 403);
  }
  const { attendance, direction } = await loadAttendanceForReviewer(user, input.attendanceId);

  if (!isReviewUnlocked(attendance.status)) {
    throw new AuthError(
      "REVIEW_LOCKED",
      "Reviews unlock after the worker checks out of this shift.",
      409
    );
  }

  try {
    const review = await prisma.review.create({
      data: {
        attendanceId: attendance.id,
        applicationId: attendance.applicationId,
        authorUserId: user.id, // always from the server session
        workerId: attendance.workerId,
        employerId: attendance.application.job.employerId,
        direction,
        rating: input.rating,
        tags: input.tags,
        comment: input.comment ?? null,
        isPublished: true,
      },
      include: reviewInclude,
    });
    return toReviewDto(review);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AuthError("DUPLICATE_REVIEW", "You have already reviewed this shift.", 409);
    }
    throw error;
  }
}

/** Published PIC→worker reviews for a worker (used by passports and applicant review). */
export async function listWorkerReviews(workerId: string, take = 20): Promise<ReviewDto[]> {
  const reviews = await prisma.review.findMany({
    where: { workerId, direction: "EMPLOYER_TO_WORKER", isPublished: true },
    relationLoadStrategy: "join",
    include: reviewInclude,
    orderBy: { createdAt: "desc" },
    take,
  });
  return reviews.map(toReviewDto);
}

/** Published worker→employer reviews for an employer. */
export async function listEmployerReviews(employerId: string, take = 20): Promise<ReviewDto[]> {
  const reviews = await prisma.review.findMany({
    where: { employerId, direction: "WORKER_TO_EMPLOYER", isPublished: true },
    relationLoadStrategy: "join",
    include: reviewInclude,
    orderBy: { createdAt: "desc" },
    take,
  });
  return reviews.map(toReviewDto);
}

export async function getReviewInbox(user: CurrentUser): Promise<ReviewInboxDto> {
  const direction = directionForRole(user.role);
  const attendanceWhere: Prisma.AttendanceWhereInput =
    user.role === "WORKER"
      ? { workerId: user.workerProfile?.id ?? "__none__" }
      : { application: { job: { employerId: user.employerProfile?.id ?? "__none__" } } };

  const [attendances, received] = await Promise.all([
    prisma.attendance.findMany({
      where: { ...attendanceWhere, status: { not: "NOT_STARTED" } },
      relationLoadStrategy: "join",
      include: {
        application: {
          include: {
            job: {
              select: {
                id: true,
                title: true,
                startAt: true,
                endAt: true,
                venue: true,
                employer: { select: { companyName: true } },
              },
            },
          },
        },
        worker: { include: { user: { select: { fullName: true } } } },
        reviews: {
          where: { direction },
          select: {
            id: true,
            direction: true,
            rating: true,
            tags: true,
            comment: true,
            createdAt: true,
            moderationStatus: true,
            reportedAt: true,
            reportReason: true,
          },
        },
      },
      orderBy: { application: { job: { startAt: "desc" } } },
      take: 100,
    }),
    user.role === "WORKER"
      ? listWorkerReviews(user.workerProfile?.id ?? "__none__", 50)
      : listEmployerReviews(user.employerProfile?.id ?? "__none__", 50),
  ]);

  const tasks: ReviewTaskDto[] = attendances.map((att) => {
    const mine = att.reviews[0] ?? null;
    const blockReason = blockReasonFor(att.status, Boolean(mine));
    const myReview: ReviewDto | null = mine
      ? {
          id: mine.id,
          direction: mine.direction,
          rating: mine.rating,
          tags: mine.tags,
          comment: mine.comment,
          createdAt: mine.createdAt.toISOString(),
          jobTitle: att.application.job.title,
          shiftDate: att.application.job.startAt.toISOString(),
          counterpartName:
            mine.direction === "EMPLOYER_TO_WORKER"
              ? att.application.job.employer.companyName
              : firstName(att.worker.user.fullName),
          moderationStatus: mine.moderationStatus,
          reportedAt: mine.reportedAt ? mine.reportedAt.toISOString() : null,
          reportReason: mine.reportReason ?? null,
        }
      : null;

    return {
      attendanceId: att.id,
      direction,
      attendanceStatus: att.status,
      jobId: att.application.job.id,
      jobTitle: att.application.job.title,
      shiftStartAt: att.application.job.startAt.toISOString(),
      shiftEndAt: att.application.job.endAt.toISOString(),
      venue: att.application.job.venue,
      counterpartName:
        user.role === "WORKER" ? att.application.job.employer.companyName : att.worker.user.fullName,
      eligible: blockReason === null,
      blockReason,
      myReview,
    };
  });

  return {
    tasks,
    received,
    summary: {
      toReview: tasks.filter((task) => task.eligible).length,
      given: tasks.filter((task) => task.myReview).length,
      received: received.length,
      averageReceived: averageRating(received.map((review) => review.rating)),
    },
    isModerator: isModerator(user),
  };
}

function toModerationItemDto(review: ReviewWithContext): ModerationReviewItemDto {
  const companyName = review.application.job.employer.companyName;
  const workerName = review.worker.user.fullName;
  const isEmployerToWorker = review.direction === "EMPLOYER_TO_WORKER";

  return {
    id: review.id,
    direction: review.direction,
    rating: review.rating,
    tags: review.tags,
    comment: review.comment,
    jobTitle: review.application.job.title,
    shiftDate: review.application.job.startAt.toISOString(),
    authorName: isEmployerToWorker ? companyName : workerName,
    targetName: isEmployerToWorker ? workerName : companyName,
    reportedAt: (review.reportedAt ?? review.createdAt).toISOString(),
    reportReason: review.reportReason ?? "",
    moderationStatus: review.moderationStatus,
  };
}

/** FR-07.10: Subject (recipient) reports a published review; never auto-hides or penalizes. */
export async function reportReview(
  user: CurrentUser,
  reviewId: string,
  input: ReportReviewInput
): Promise<ReviewDto> {
  const existing = await prisma.review.findUnique({
    where: { id: reviewId },
    include: reviewInclude,
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Review not found.", 404);
  }

  const allowed = canReportReview({
    direction: existing.direction,
    callerWorkerId: user.workerProfile?.id,
    callerEmployerId: user.employerProfile?.id,
    reviewWorkerId: existing.workerId,
    reviewEmployerId: existing.employerId,
    isPublished: existing.isPublished,
  });

  if (!allowed) {
    throw new AuthError("FORBIDDEN", "Only the recipient of a published review may report it.", 403);
  }

  if (existing.moderationStatus === "PENDING") {
    throw new AuthError("ALREADY_REPORTED", "This review has already been reported for moderation.", 409);
  }

  const updated = await prisma.review.update({
    where: { id: existing.id },
    data: {
      moderationStatus: "PENDING",
      reportedAt: new Date(),
      reportedByUserId: user.id,
      reportReason: input.reason,
    },
    include: reviewInclude,
  });

  return toReviewDto(updated);
}

/** FR-07.11: Moderator queue of pending reported reviews (newest reported first). */
export async function listPendingModerationReviews(): Promise<ModerationReviewItemDto[]> {
  const reviews = await prisma.review.findMany({
    where: { moderationStatus: "PENDING" },
    include: reviewInclude,
    orderBy: [{ reportedAt: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return reviews.map(toModerationItemDto);
}

/** FR-07.11: Moderator decision — UPHELD keeps public; REMOVED unpublishes without account penalties. */
export async function moderateReview(
  moderator: CurrentUser,
  reviewId: string,
  input: ModerateReviewInput
): Promise<ModerationReviewItemDto> {
  const existing = await prisma.review.findUnique({
    where: { id: reviewId },
    include: reviewInclude,
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Review not found.", 404);
  }

  const outcome = resolveModerationOutcome(input.decision);
  const updated = await prisma.review.update({
    where: { id: existing.id },
    data: {
      moderationStatus: outcome.moderationStatus,
      isPublished: outcome.isPublished,
      moderatedAt: new Date(),
      moderatedByUserId: moderator.id,
      moderationNote: input.note?.trim() ? input.note.trim() : null,
    },
    include: reviewInclude,
  });

  return toModerationItemDto(updated);
}
