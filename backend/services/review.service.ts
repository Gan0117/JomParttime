import "server-only";
import { Prisma } from "@prisma/client";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  averageRating,
  directionForRole,
  isReviewUnlocked,
  type ReviewDirectionValue,
} from "@/shared/lib/review-rules";
import type {
  ReviewBlockReason,
  ReviewDto,
  ReviewEligibilityDto,
  ReviewInboxDto,
  ReviewTaskDto,
  SubmitReviewInput,
} from "@/shared/validations/review";

const reviewInclude = {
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

  const attendances = await prisma.attendance.findMany({
    where: { ...attendanceWhere, status: { not: "NOT_STARTED" } },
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
      reviews: { where: { direction }, include: reviewInclude },
    },
    orderBy: { application: { job: { startAt: "desc" } } },
    take: 100,
  });

  const tasks: ReviewTaskDto[] = attendances.map((att) => {
    const mine = att.reviews[0] ?? null;
    const blockReason = blockReasonFor(att.status, Boolean(mine));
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
      myReview: mine ? toReviewDto(mine) : null,
    };
  });

  const received =
    user.role === "WORKER"
      ? await listWorkerReviews(user.workerProfile?.id ?? "__none__", 50)
      : await listEmployerReviews(user.employerProfile?.id ?? "__none__", 50);

  return {
    tasks,
    received,
    summary: {
      toReview: tasks.filter((task) => task.eligible).length,
      given: tasks.filter((task) => task.myReview).length,
      received: received.length,
      averageReceived: averageRating(received.map((review) => review.rating)),
    },
  };
}
