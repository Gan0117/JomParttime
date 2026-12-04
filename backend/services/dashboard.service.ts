import "server-only";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import { getMyPassport } from "@/backend/services/passport.service";
import { listEmployerReviews } from "@/backend/services/review.service";
import type {
  AttendanceReminderItem,
  DashboardApplicationItem,
  EmployerDashboardDto,
  WorkerDashboardDto,
} from "@/shared/validations/dashboard";

const HOUR = 60 * 60 * 1000;
/** Show a check-in reminder from 24h before start; keep check-out reminders up to 12h after end. */
const REMINDER_LOOKAHEAD = 24 * HOUR;
const CHECKOUT_GRACE = 12 * HOUR;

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
  };
}

export async function getWorkerDashboard(user: CurrentUser, now = new Date()): Promise<WorkerDashboardDto> {
  const workerId = user.workerProfile?.id;
  if (user.role !== "WORKER" || !workerId) throw new AuthError("FORBIDDEN", "Worker dashboard only.", 403);

  const [calendar, pending, recent, reminderApps, passport, reviewable] = await Promise.all([
    getUnifiedWorkerCalendar(user.id, { from: now }),
    prisma.application.findMany({
      where: { workerId, status: "PENDING", job: { startAt: { gt: now } } },
      include: { job: { select: applicationJobSelect } },
      orderBy: { job: { startAt: "asc" } },
      take: 5,
    }),
    prisma.application.findMany({
      where: { workerId, status: { in: ["ACCEPTED", "REJECTED"] } },
      include: { job: { select: applicationJobSelect } },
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

  return {
    upcomingShifts: events.filter((event) => event.status !== "PENDING_CONFIRMATION").slice(0, 5),
    conflicts: events.filter((event) => event.conflictsWith.length > 0),
    pendingApplications: pending.map(toApplicationItem),
    recentUpdates: recent.map(toApplicationItem),
    reminders,
    stats: {
      confirmedCommitments: events.filter((event) => event.status !== "PENDING_CONFIRMATION").length,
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
  const [activeJobs, totalApplications, pendingApplications, selectedWorkers, upcoming, verifications, verificationCount, reviewable, recentReviews] =
    await Promise.all([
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
    ]);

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
  };
}
