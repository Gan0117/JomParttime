import "server-only";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { publicPassportPath } from "@/backend/services/passport.service";
import { reviewInclude, toReviewDto } from "@/backend/services/review.service";
import { hasTimeOverlap } from "@/shared/lib/calendar-math";
import { getPassportCompletion, sumVerifiedHours } from "@/shared/lib/passport-rules";
import { averageRating } from "@/shared/lib/review-rules";
import { bucketByDay, bucketByMonth, ratingDistribution, startOfMytDay } from "@/shared/lib/viz-math";
import type { CalendarEventDto, CalendarEventStatus } from "@/shared/validations/calendar";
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
  const workerProfile = user.workerProfile;
  const workerId = workerProfile?.id;
  if (user.role !== "WORKER" || !workerProfile || !workerId) {
    throw new AuthError("FORBIDDEN", "Worker dashboard only.", 403);
  }

  const timelineStart = startOfMytDay(now);
  const timelineEnd = new Date(timelineStart.getTime() + TIMELINE_DAYS * 24 * HOUR);
  const reminderStartCutoff = new Date(now.getTime() + REMINDER_LOOKAHEAD);
  const reminderEndCutoff = new Date(now.getTime() - CHECKOUT_GRACE);

  const [allApplications, captures, attendances, reviews] = await Promise.all([
    prisma.application.findMany({
      where: { workerId },
      relationLoadStrategy: "join",
      select: {
        id: true,
        status: true,
        updatedAt: true,
        job: {
          select: {
            id: true,
            title: true,
            venue: true,
            startAt: true,
            endAt: true,
            hourlyRate: true,
            dressCode: true,
            instructions: true,
            employer: { select: { companyName: true } },
          },
        },
        attendance: { select: { status: true } },
      },
    }),
    prisma.jobCapture.findMany({
      where: {
        workerId,
        commitmentStatus: { in: ["CONFIRMED", "PENDING_CONFIRMATION", "CONFLICTED"] },
        startAt: { not: null },
        endAt: { not: null, gte: timelineStart },
      },
      select: {
        id: true,
        jobTitle: true,
        companyName: true,
        venue: true,
        startAt: true,
        endAt: true,
        hourlyRate: true,
        dressCode: true,
        reportingInstructions: true,
        commitmentStatus: true,
      },
    }),
    prisma.attendance.findMany({
      where: { workerId, status: { in: ["CHECKED_OUT", "VERIFIED"] } },
      relationLoadStrategy: "join",
      select: {
        status: true,
        verificationStatus: true,
        verifiedHours: true,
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
        reviews: {
          where: { direction: "WORKER_TO_EMPLOYER" },
          select: { id: true },
        },
      },
    }),
    prisma.review.findMany({
      where: { workerId, direction: "EMPLOYER_TO_WORKER", isPublished: true },
      select: { rating: true },
    }),
  ]);

  const applicationMix = { pending: 0, accepted: 0, rejected: 0, withdrawn: 0 };
  const pendingFuture: typeof allApplications = [];
  const recentUpdatesRaw: typeof allApplications = [];
  const reminderApps: typeof allApplications = [];
  const pendingInWindow: typeof allApplications = [];
  const calendarEvents: CalendarEventDto[] = [];

  for (const app of allApplications) {
    if (app.status === "PENDING") {
      applicationMix.pending += 1;
      if (app.job.startAt > now) pendingFuture.push(app);
      if (app.job.startAt < timelineEnd && app.job.endAt > timelineStart) pendingInWindow.push(app);
    } else if (app.status === "ACCEPTED") {
      applicationMix.accepted += 1;
      recentUpdatesRaw.push(app);
      if (app.job.startAt <= reminderStartCutoff && app.job.endAt >= reminderEndCutoff) {
        reminderApps.push(app);
      }
      if (app.job.endAt >= timelineStart) {
        calendarEvents.push({
          id: `app-${app.id}`,
          source: "MARKETPLACE",
          title: app.job.title,
          companyName: app.job.employer.companyName,
          venue: app.job.venue,
          startAt: app.job.startAt.toISOString(),
          endAt: app.job.endAt.toISOString(),
          hourlyRate: app.job.hourlyRate ? Number(app.job.hourlyRate) : null,
          dressCode: app.job.dressCode,
          instructions: app.job.instructions,
          status: "CONFIRMED",
          applicationId: app.id,
          captureId: null,
          conflictsWith: [],
        });
      }
    } else if (app.status === "REJECTED") {
      applicationMix.rejected += 1;
      recentUpdatesRaw.push(app);
    } else if (app.status === "WITHDRAWN") {
      applicationMix.withdrawn += 1;
    }
  }

  pendingFuture.sort((a, b) => a.job.startAt.getTime() - b.job.startAt.getTime());
  recentUpdatesRaw.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  reminderApps.sort((a, b) => a.job.startAt.getTime() - b.job.startAt.getTime());

  const pending = pendingFuture.slice(0, 5);
  const recent = recentUpdatesRaw.slice(0, 5);
  const pendingCount = pendingFuture.length;

  for (const cap of captures) {
    if (!cap.startAt || !cap.endAt) continue;
    const status: CalendarEventStatus =
      cap.commitmentStatus === "CONFLICTED"
        ? "CONFLICTED"
        : cap.commitmentStatus === "PENDING_CONFIRMATION"
          ? "PENDING_CONFIRMATION"
          : "CONFIRMED";
    calendarEvents.push({
      id: `cap-${cap.id}`,
      source: "EXTERNAL_CHAT",
      title: cap.jobTitle ?? "External Shift",
      companyName: cap.companyName,
      venue: cap.venue,
      startAt: cap.startAt.toISOString(),
      endAt: cap.endAt.toISOString(),
      hourlyRate: cap.hourlyRate ? Number(cap.hourlyRate) : null,
      dressCode: cap.dressCode,
      instructions: cap.reportingInstructions,
      status,
      applicationId: null,
      captureId: cap.id,
      conflictsWith: [],
    });
  }

  for (let i = 0; i < calendarEvents.length; i++) {
    for (let j = i + 1; j < calendarEvents.length; j++) {
      const a = calendarEvents[i];
      const b = calendarEvents[j];
      const aStart = new Date(a.startAt);
      const aEnd = new Date(a.endAt);
      const bStart = new Date(b.startAt);
      const bEnd = new Date(b.endAt);

      if (hasTimeOverlap(aStart, aEnd, bStart, bEnd)) {
        a.conflictsWith.push({
          id: b.id,
          title: b.title,
          source: b.source,
          startAt: b.startAt,
          endAt: b.endAt,
          venue: b.venue,
        });
        b.conflictsWith.push({
          id: a.id,
          title: a.title,
          source: a.source,
          startAt: a.startAt,
          endAt: a.endAt,
          venue: a.venue,
        });

        if (a.status === "CONFIRMED") a.status = "CONFLICTED";
        if (b.status === "CONFIRMED") b.status = "CONFLICTED";
      }
    }
  }

  const events = calendarEvents.sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)
  );
  const futureEvents = events.filter((event) => Date.parse(event.endAt) >= now.getTime());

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

  let reviewable = 0;
  let completedShifts = 0;
  const verifiedHistory: Array<{ shiftDate: Date; hours: number | null }> = [];
  for (const att of attendances) {
    if (att.reviews.length === 0) reviewable += 1;
    if (att.verificationStatus === "VERIFIED") {
      completedShifts += 1;
      verifiedHistory.push({
        shiftDate: att.application.job.startAt,
        hours: att.verifiedHours === null ? null : Number(att.verifiedHours),
      });
    }
  }

  const verifiedHours = sumVerifiedHours(verifiedHistory.map((item) => item.hours));
  const monthlyHours = bucketByMonth(
    verifiedHistory.map((item) => ({ date: item.shiftDate, value: item.hours ?? 0 })),
    now
  );
  const reputation = {
    averageRating: averageRating(reviews.map((review) => review.rating)),
    totalReviews: reviews.length,
  };
  const completion = getPassportCompletion({
    hasPhoto: Boolean(user.avatarUrl),
    headline: workerProfile.headline,
    bio: workerProfile.bio,
    skills: workerProfile.skills,
    languages: workerProfile.languages,
    completedShifts,
    totalReviews: reviews.length,
  });

  return {
    generatedAt: now.toISOString(),
    timelineStart: timelineStart.toISOString(),
    timeline,
    monthlyHours,
    applicationMix,
    reputation,
    upcomingShifts: futureEvents.filter((event) => event.status !== "PENDING_CONFIRMATION").slice(0, 5),
    conflicts: futureEvents.filter((event) => event.conflictsWith.length > 0),
    pendingApplications: pending.map(toApplicationItem),
    recentUpdates: recent.map(toApplicationItem),
    reminders,
    stats: {
      confirmedCommitments: futureEvents.filter((event) => event.status !== "PENDING_CONFIRMATION").length,
      pendingApplications: pendingCount,
      verifiedHours,
      completedShifts,
      reviewsToGive: reviewable,
    },
    passport: {
      completion,
      isPublic: workerProfile.isPassportPublic,
      publicPath: publicPassportPath(workerProfile.passportToken),
    },
  };
}

export async function getEmployerDashboard(user: CurrentUser, now = new Date()): Promise<EmployerDashboardDto> {
  const employerId = user.employerProfile?.id;
  if (user.role !== "EMPLOYER" || !employerId) {
    throw new AuthError("FORBIDDEN", "Employer dashboard only.", 403);
  }

  const since = new Date(startOfMytDay(now).getTime() - 13 * 24 * HOUR);
  const [jobs, receivedReviewsRaw] = await Promise.all([
    prisma.job.findMany({
      where: { employerId },
      relationLoadStrategy: "join",
      select: {
        id: true,
        title: true,
        venue: true,
        startAt: true,
        endAt: true,
        status: true,
        requiredWorkers: true,
        applications: {
          select: {
            status: true,
            appliedAt: true,
            attendance: {
              select: {
                id: true,
                status: true,
                verificationStatus: true,
                checkOutAt: true,
                worker: { select: { user: { select: { fullName: true } } } },
                reviews: {
                  where: { direction: "EMPLOYER_TO_WORKER" },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.review.findMany({
      where: { employerId, direction: "WORKER_TO_EMPLOYER", isPublished: true },
      relationLoadStrategy: "join",
      include: reviewInclude,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let activeJobs = 0;
  let totalApplications = 0;
  let pendingApplications = 0;
  let selectedWorkers = 0;
  let acceptedAllTime = 0;
  let checkedOutCount = 0;
  let verifiedCount = 0;
  let reviewable = 0;
  let reviewedCount = 0;
  const recentAppliedDates: Date[] = [];

  const upcomingCandidates: typeof jobs = [];
  const pendingVerificationCandidates: Array<{
    attendanceId: string;
    jobId: string;
    jobTitle: string;
    workerName: string;
    checkOutAt: Date | null;
  }> = [];

  for (const job of jobs) {
    const isUpcoming = job.endAt >= now;
    if (job.status === "OPEN" && isUpcoming) activeJobs += 1;
    if ((job.status === "OPEN" || job.status === "CLOSED") && isUpcoming) {
      upcomingCandidates.push(job);
    }

    for (const app of job.applications) {
      if (app.status !== "WITHDRAWN") totalApplications += 1;
      if (app.status === "PENDING") pendingApplications += 1;
      if (app.status === "ACCEPTED") {
        acceptedAllTime += 1;
        if (isUpcoming) selectedWorkers += 1;
      }
      if (app.appliedAt >= since) recentAppliedDates.push(app.appliedAt);

      const att = app.attendance;
      if (!att) continue;
      if (att.status === "CHECKED_OUT") checkedOutCount += 1;
      if (att.status === "VERIFIED") verifiedCount += 1;
      if (att.status === "CHECKED_OUT" && att.verificationStatus === "PENDING") {
        pendingVerificationCandidates.push({
          attendanceId: att.id,
          jobId: job.id,
          jobTitle: job.title,
          workerName: att.worker.user.fullName,
          checkOutAt: att.checkOutAt,
        });
      }
      if ((att.status === "CHECKED_OUT" || att.status === "VERIFIED") && att.reviews.length === 0) {
        reviewable += 1;
      }
      reviewedCount += att.reviews.length;
    }
  }

  upcomingCandidates.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  pendingVerificationCandidates.sort(
    (a, b) => (b.checkOutAt?.getTime() ?? -Infinity) - (a.checkOutAt?.getTime() ?? -Infinity)
  );

  const recentReviews = receivedReviewsRaw.slice(0, 3).map(toReviewDto);
  const ratings = receivedReviewsRaw.map((review) => review.rating);

  return {
    stats: {
      activeJobs,
      totalApplications,
      pendingApplications,
      selectedWorkers,
      pendingVerifications: pendingVerificationCandidates.length,
      reviewsToGive: reviewable,
    },
    upcomingJobs: upcomingCandidates.slice(0, 5).map((job) => ({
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
    pendingVerifications: pendingVerificationCandidates.slice(0, 5).map((item) => ({
      attendanceId: item.attendanceId,
      jobId: item.jobId,
      jobTitle: item.jobTitle,
      workerName: item.workerName,
      checkOutAt: item.checkOutAt?.toISOString() ?? null,
    })),
    recentReviews,
    funnel: {
      applied: totalApplications,
      pending: pendingApplications,
      accepted: acceptedAllTime,
      checkedOut: checkedOutCount + verifiedCount,
      verified: verifiedCount,
      reviewed: reviewedCount,
    },
    applicationsByDay: bucketByDay(recentAppliedDates, now),
    ratingDistribution: ratingDistribution(ratings),
    averageReceived: averageRating(ratings),
  };
}
