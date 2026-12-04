import "server-only";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import { getMyPassport } from "@/backend/services/passport.service";
import { listEmployerReviews } from "@/backend/services/review.service";
import { averageRating } from "@/shared/lib/review-rules";
import { bucketByDay, ratingDistribution, startOfMytDay } from "@/shared/lib/viz-math";
import type {
  AttendanceReminderItem,
  DashboardApplicationItem,
  DashboardTimelineItem,
  EmployerDashboardDto,
  WorkerDashboardDto,
} from "@/shared/validations/dashboard";

const HOUR = 60 * 60 * 1000;
/** Show a check-in reminder from 24h before start; keep check-out reminders up to 12h after end. */
const REMINDER_LOOKAHEAD = 24 * HOUR;
const CHECKOUT_GRACE = 12 * HOUR;
const TIMELINE_DAYS = 14;

const applicationJobSelect = {
  id: true,
  title: true,
  startAt: true,
  endAt: true,
  venue: true,
  employer: { select: { companyName: true } },
} as const;

function toApplicationItem(app: {
  id: string;
  status: string;
  updatedAt: Date;
  job: { id: string; title: string; startAt: Date; endAt: Date; employer: { companyName: string } };
  attendance?: { status: string } | null;
}): DashboardApplicationItem {
  return {
    applicationId: app.id,
    jobId: app.job.id,
    jobTitle: app.job.title,
    companyName: app.job.employer.companyName,
    startAt: app.job.startAt.toISOString(),
    endAt: app.job.endAt.toISOString(),
    status: app.status,
    updatedAt: app.updatedAt.toISOString(),
    attendanceStatus: app.attendance?.status ?? null,
  };
}

export async function getWorkerDashboard(user: CurrentUser, now = new Date()): Promise<WorkerDashboardDto> {
  const workerId = user.workerProfile?.id;
  if (user.role !== "WORKER" || !workerId) throw new AuthError("FORBIDDEN", "Worker dashboard only.", 403);

  const timelineStart = startOfMytDay(now);
  const timelineEnd = new Date(timelineStart.getTime() + TIMELINE_DAYS * 24 * HOUR);

  const [calendar, pending, recent, reminderApps, passport, reviewable, mix, pendingInWindow] = await Promise.all([
    getUnifiedWorkerCalendar(user.id, { from: timelineStart }),
    prisma.application.findMany({
      where: { workerId, status: "PENDING", job: { startAt: { gt: now } } },
      include: { job: { select: applicationJobSelect } },
      orderBy: { job: { startAt: "asc" } },
      take: 5,
    }),
    prisma.application.findMany({
      where: { workerId, status: { in: ["ACCEPTED", "REJECTED"] } },
      include: { job: { select: applicationJobSelect }, attendance: { select: { status: true } } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.application.findMany({
      where: {
        workerId,
        status: "ACCEPTED",
        job: {
          startAt: { lte: new Date(now.getTime() + REMINDER_LOOKAHEAD) },
          endAt: { gte: new Date(now.getTime() - CHECKOUT_GRACE) },
        },
      },
      include: { job: { select: applicationJobSelect }, attendance: { select: { status: true } } },
      orderBy: { job: { startAt: "asc" } },
    }),
    getMyPassport(user),
    prisma.attendance.findMany({
      where: { workerId, status: { in: ["CHECKED_OUT", "VERIFIED"] } },
      select: { reviews: { where: { direction: "WORKER_TO_EMPLOYER" }, select: { id: true } } },
    }),
    prisma.application.groupBy({ by: ["status"], where: { workerId }, _count: { _all: true } }),
    prisma.application.findMany({
      where: { workerId, status: "PENDING", job: { startAt: { lt: timelineEnd }, endAt: { gt: timelineStart } } },
      include: { job: { select: applicationJobSelect } },
    }),
  ]);

  const pendingCount = await prisma.application.count({
    where: { workerId, status: "PENDING", job: { startAt: { gt: now } } },
  });

  const reminders: AttendanceReminderItem[] = [];
  for (const app of reminderApps) {
    const status = app.attendance?.status ?? "NOT_STARTED";
    const action = status === "NOT_STARTED" ? "CHECK_IN" : status === "CHECKED_IN" ? "CHECK_OUT" : null;
    if (!action) continue;
    if (action === "CHECK_IN" && app.job.endAt < now) continue;
    reminders.push({
      applicationId: app.id,
      jobTitle: app.job.title,
      venue: app.job.venue,
      startAt: app.job.startAt.toISOString(),
      endAt: app.job.endAt.toISOString(),
      action,
    });
  }

  const events = [...calendar.events].sort((a, b) => a.startAt.localeCompare(b.startAt));
  const futureEvents = events.filter((event) => Date.parse(event.endAt) >= now.getTime());
  const mixCount = (status: string) => mix.find((row) => row.status === status)?._count._all ?? 0;

  const timeline: DashboardTimelineItem[] = [
    ...events
      .filter((event) => Date.parse(event.startAt) < timelineEnd.getTime())
      .map((event) => ({
        id: event.id,
        title: event.title,
        subtitle: event.venue,
        startAt: event.startAt,
        endAt: event.endAt,
        kind: (event.conflictsWith.length > 0 || event.status === "CONFLICTED"
          ? "conflict"
          : event.status === "PENDING_CONFIRMATION"
            ? "pending"
            : event.source === "MARKETPLACE"
              ? "confirmed"
              : "external") as DashboardTimelineItem["kind"],
        href: event.applicationId ? `/attendance/${event.applicationId}` : "/calendar",
      })),
    ...pendingInWindow.map((app) => ({
      id: `pending:${app.id}`,
      title: app.job.title,
      subtitle: app.job.employer.companyName,
      startAt: app.job.startAt.toISOString(),
      endAt: app.job.endAt.toISOString(),
      kind: "pending" as const,
      href: `/marketplace/${app.job.id}`,
    })),
  ];

  return {
    generatedAt: now.toISOString(),
    timelineStart: timelineStart.toISOString(),
    timeline,
    monthlyHours: passport.monthlyHours,
    applicationMix: {
      pending: mixCount("PENDING"),
      accepted: mixCount("ACCEPTED"),
      rejected: mixCount("REJECTED"),
      withdrawn: mixCount("WITHDRAWN"),
    },
    reputation: { averageRating: passport.reputation.averageRating, totalReviews: passport.reputation.totalReviews },
    upcomingShifts: futureEvents.filter((event) => event.status !== "PENDING_CONFIRMATION").slice(0, 5),
    conflicts: futureEvents.filter((event) => event.conflictsWith.length > 0),
    pendingApplications: pending.map(toApplicationItem),
    recentUpdates: recent.map(toApplicationItem),
    reminders,
    stats: {
      confirmedCommitments: futureEvents.filter((event) => event.status !== "PENDING_CONFIRMATION").length,
      pendingApplications: pendingCount,
      verifiedHours: passport.reputation.verifiedHours,
      completedShifts: passport.reputation.completedShifts,
      reviewsToGive: reviewable.filter((attendance) => attendance.reviews.length === 0).length,
    },
    passport: { completion: passport.completion, isPublic: passport.isPublic, publicPath: passport.publicPath },
  };
}

export async function getEmployerDashboard(user: CurrentUser, now = new Date()): Promise<EmployerDashboardDto> {
  const employerId = user.employerProfile?.id;
  if (user.role !== "EMPLOYER" || !employerId) throw new AuthError("FORBIDDEN", "Employer dashboard only.", 403);

  const ownJob = { employerId };
  const since = new Date(startOfMytDay(now).getTime() - 13 * 24 * HOUR);
  const [
    activeJobs,
    totalApplications,
    pendingApplications,
    selectedWorkers,
    upcoming,
    verifications,
    verificationCount,
    reviewable,
    recentReviews,
    acceptedAllTime,
    attendanceMix,
    reviewedCount,
    recentApplications,
    receivedRatings,
  ] = await Promise.all([
      prisma.job.count({ where: { employerId, status: "OPEN", endAt: { gte: now } } }),
      prisma.application.count({ where: { job: ownJob, status: { not: "WITHDRAWN" } } }),
      prisma.application.count({ where: { job: ownJob, status: "PENDING" } }),
      prisma.application.count({ where: { job: { ...ownJob, endAt: { gte: now } }, status: "ACCEPTED" } }),
      prisma.job.findMany({
        where: { employerId, status: { in: ["OPEN", "CLOSED"] }, endAt: { gte: now } },
        include: { applications: { select: { status: true } } },
        orderBy: { startAt: "asc" },
        take: 5,
      }),
      prisma.attendance.findMany({
        where: { status: "CHECKED_OUT", verificationStatus: "PENDING", application: { job: ownJob } },
        include: {
          worker: { select: { user: { select: { fullName: true } } } },
          application: { select: { job: { select: { id: true, title: true } } } },
        },
        orderBy: { checkOutAt: "desc" },
        take: 5,
      }),
      prisma.attendance.count({
        where: { status: "CHECKED_OUT", verificationStatus: "PENDING", application: { job: ownJob } },
      }),
      prisma.attendance.findMany({
        where: { status: { in: ["CHECKED_OUT", "VERIFIED"] }, application: { job: ownJob } },
        select: { reviews: { where: { direction: "EMPLOYER_TO_WORKER" }, select: { id: true } } },
      }),
      listEmployerReviews(employerId, 3),
      prisma.application.count({ where: { job: ownJob, status: "ACCEPTED" } }),
      prisma.attendance.groupBy({
        by: ["status"],
        where: { application: { job: ownJob } },
        _count: { _all: true },
      }),
      prisma.review.count({ where: { employerId, direction: "EMPLOYER_TO_WORKER" } }),
      prisma.application.findMany({ where: { job: ownJob, appliedAt: { gte: since } }, select: { appliedAt: true } }),
      prisma.review.findMany({
        where: { employerId, direction: "WORKER_TO_EMPLOYER", isPublished: true },
        select: { rating: true },
      }),
    ]);
  const attendanceCount = (status: string) => attendanceMix.find((row) => row.status === status)?._count._all ?? 0;
  const ratings = receivedRatings.map((review) => review.rating);

  return {
    stats: {
      activeJobs,
      totalApplications,
      pendingApplications,
      selectedWorkers,
      pendingVerifications: verificationCount,
      reviewsToGive: reviewable.filter((attendance) => attendance.reviews.length === 0).length,
    },
    upcomingJobs: upcoming.map((job) => ({
      jobId: job.id,
      title: job.title,
      venue: job.venue,
      startAt: job.startAt.toISOString(),
      endAt: job.endAt.toISOString(),
      status: job.status,
      requiredWorkers: job.requiredWorkers,
      acceptedCount: job.applications.filter((app) => app.status === "ACCEPTED").length,
      pendingCount: job.applications.filter((app) => app.status === "PENDING").length,
    })),
    pendingVerifications: verifications.map((attendance) => ({
      attendanceId: attendance.id,
      jobId: attendance.application.job.id,
      jobTitle: attendance.application.job.title,
      workerName: attendance.worker.user.fullName,
      checkOutAt: attendance.checkOutAt?.toISOString() ?? null,
    })),
    recentReviews,
    funnel: {
      applied: totalApplications,
      pending: pendingApplications,
      accepted: acceptedAllTime,
      checkedOut: attendanceCount("CHECKED_OUT") + attendanceCount("VERIFIED"),
      verified: attendanceCount("VERIFIED"),
      reviewed: reviewedCount,
    },
    applicationsByDay: bucketByDay(
      recentApplications.map((app) => app.appliedAt),
      now
    ),
    ratingDistribution: ratingDistribution(ratings),
    averageReceived: averageRating(ratings),
  };
}
