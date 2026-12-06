import "server-only";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import type { NotificationFeedDto, NotificationItem } from "@/shared/validations/notification";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** How far back the feed looks. Older events stay visible on their own pages. */
const FEED_WINDOW = 30 * DAY;
/** Shift reminders appear from 24h before the shift starts until it ends. */
const REMINDER_LOOKAHEAD = 24 * HOUR;
const FEED_LIMIT = 30;

const MYT_WHEN = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function when(date: Date | string): string {
  return MYT_WHEN.format(typeof date === "string" ? new Date(date) : date);
}

function hoursLabel(value: unknown): string {
  const hours = value == null ? null : Number(value);
  return hours == null || Number.isNaN(hours) ? "" : ` (${Number.isInteger(hours) ? hours : hours.toFixed(1)}h)`;
}

function byNewest(items: NotificationItem[]): NotificationItem[] {
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, FEED_LIMIT);
}

/**
 * Derived in-app notification feed (FR-10.1–10.4). Reads only records the
 * signed-in user already owns, so it needs no extra permission rules.
 */
export async function getNotificationFeed(user: CurrentUser, now = new Date()): Promise<NotificationFeedDto> {
  const items =
    user.role === "EMPLOYER" ? await employerNotifications(user, now) : await workerNotifications(user, now);
  return { generatedAt: now.toISOString(), items: byNewest(items) };
}

async function workerNotifications(user: CurrentUser, now: Date): Promise<NotificationItem[]> {
  const worker = user.workerProfile;
  if (!worker) throw new AuthError("PROFILE_REQUIRED", "Worker profile not found.", 403);
  const since = new Date(now.getTime() - FEED_WINDOW);

  const [decided, upcoming, attendance, reviews, calendar, cancelRequests] = await Promise.all([
    prisma.application.findMany({
      where: { workerId: worker.id, status: { in: ["ACCEPTED", "REJECTED"] }, updatedAt: { gte: since } },
      select: {
        id: true,
        status: true,
        updatedAt: true,
        job: { select: { id: true, title: true, startAt: true, employer: { select: { companyName: true } } } },
      },
    }),
    prisma.application.findMany({
      where: {
        workerId: worker.id,
        status: "ACCEPTED",
        job: { startAt: { lte: new Date(now.getTime() + REMINDER_LOOKAHEAD) }, endAt: { gt: now } },
      },
      select: {
        id: true,
        attendance: { select: { status: true } },
        job: { select: { title: true, startAt: true, endAt: true, venue: true } },
      },
    }),
    prisma.attendance.findMany({
      where: { workerId: worker.id, verificationStatus: { in: ["VERIFIED", "FLAGGED"] }, verifiedAt: { gte: since } },
      select: {
        id: true,
        applicationId: true,
        verificationStatus: true,
        verifiedAt: true,
        verifiedHours: true,
        verificationNote: true,
        application: { select: { job: { select: { title: true } } } },
      },
    }),
    prisma.review.findMany({
      where: { workerId: worker.id, direction: "EMPLOYER_TO_WORKER", isPublished: true, createdAt: { gte: since } },
      select: {
        id: true,
        rating: true,
        createdAt: true,
        employer: { select: { companyName: true } },
        application: { select: { job: { select: { title: true } } } },
      },
    }),
    getUnifiedWorkerCalendar(user.id, { from: now, workerProfileId: worker.id }),
    prisma.application.findMany({
      where: {
        workerId: worker.id,
        status: "ACCEPTED",
        cancelRequestStatus: "PENDING",
        cancelRequestedBy: "EMPLOYER",
      },
      select: {
        id: true,
        cancelRequestedAt: true,
        cancelRequestReason: true,
        job: { select: { title: true, employer: { select: { companyName: true } } } },
      },
    }),
  ]);

  const items: NotificationItem[] = [];

  for (const app of decided) {
    const accepted = app.status === "ACCEPTED";
    items.push({
      id: `application:${app.id}:${app.status}`,
      kind: accepted ? "APPLICATION_ACCEPTED" : "APPLICATION_REJECTED",
      tone: accepted ? "verified" : "neutral",
      title: accepted ? `You were selected for ${app.job.title}` : `Not selected for ${app.job.title}`,
      body: accepted
        ? `${app.job.employer.companyName} accepted your application. The shift on ${when(app.job.startAt)} is now in your calendar.`
        : `${app.job.employer.companyName} filled this shift with other applicants.`,
      at: app.updatedAt.toISOString(),
      href: accepted ? "/calendar" : "/applications",
    });
  }

  for (const app of upcoming) {
    const status = app.attendance?.status ?? "NOT_STARTED";
    if (status !== "NOT_STARTED" && status !== "CHECKED_IN") continue;
    const started = app.job.startAt.getTime() <= now.getTime();
    const checkOut = status === "CHECKED_IN";
    items.push({
      id: `reminder:${app.id}:${status}`,
      kind: "SHIFT_REMINDER",
      tone: "pending",
      title: checkOut
        ? `Remember to check out of ${app.job.title}`
        : started
          ? `${app.job.title} has started. Check in now`
          : `Upcoming shift: ${app.job.title}`,
      body: `${when(app.job.startAt)} at ${app.job.venue}. Check-in and check-out need a live photo.`,
      // Surface the reminder when its window opens, never in the future.
      at: new Date(Math.min(now.getTime(), Math.max(app.job.startAt.getTime() - REMINDER_LOOKAHEAD, 0))).toISOString(),
      href: `/attendance/${app.id}`,
    });
  }

  const seenPairs = new Set<string>();
  for (const event of calendar.events) {
    for (const other of event.conflictsWith) {
      const pair = [event.id, other.id].sort().join("|");
      if (seenPairs.has(pair)) continue;
      seenPairs.add(pair);
      items.push({
        id: `conflict:${pair}:${event.startAt}:${other.startAt}`,
        kind: "SCHEDULE_CONFLICT",
        tone: "conflict",
        title: `Schedule clash: ${event.title} and ${other.title}`,
        body: `Both shifts overlap on ${when(event.startAt)}. Nothing was cancelled. Open your calendar to decide.`,
        at: now.toISOString(),
        href: "/calendar",
      });
    }
  }

  for (const record of attendance) {
    if (!record.verifiedAt) continue;
    const verified = record.verificationStatus === "VERIFIED";
    items.push({
      id: `attendance:${record.id}:${record.verificationStatus}`,
      kind: verified ? "ATTENDANCE_VERIFIED" : "ATTENDANCE_FLAGGED",
      tone: verified ? "verified" : "conflict",
      title: verified
        ? `Attendance verified for ${record.application.job.title}${hoursLabel(record.verifiedHours)}`
        : `Attendance flagged for review: ${record.application.job.title}`,
      body: verified
        ? "The PIC confirmed your check-in and check-out. These hours now count on your Work Passport."
        : record.verificationNote
          ? `PIC note: ${record.verificationNote}`
          : "The PIC asked for a closer look. No penalty is applied automatically.",
      at: record.verifiedAt.toISOString(),
      href: verified ? "/passport" : `/attendance/${record.applicationId}`,
    });
  }

  for (const review of reviews) {
    items.push({
      id: `review:${review.id}`,
      kind: "REVIEW_RECEIVED",
      tone: "info",
      title: `New ${review.rating}-star review from ${review.employer.companyName}`,
      body: `For ${review.application.job.title}. It now counts toward your public rating.`,
      at: review.createdAt.toISOString(),
      href: "/reviews",
    });
  }

  for (const req of cancelRequests) {
    items.push({
      id: `cancel-req:${req.id}:${req.cancelRequestedAt?.toISOString() ?? ""}`,
      kind: "APPLICATION_WITHDRAWN",
      tone: "pending",
      title: `Cancellation requested for ${req.job.title}`,
      body: `${req.job.employer.companyName} requested to cancel: "${req.cancelRequestReason ?? ""}". Approve or decline.`,
      at: (req.cancelRequestedAt ?? now).toISOString(),
      href: "/applications",
    });
  }

  return items;
}

async function employerNotifications(user: CurrentUser, now: Date): Promise<NotificationItem[]> {
  const employer = user.employerProfile;
  if (!employer) throw new AuthError("PROFILE_REQUIRED", "Employer profile not found.", 403);
  const since = new Date(now.getTime() - FEED_WINDOW);

  const [applications, awaiting, reviews, cancelRequests] = await Promise.all([
    prisma.application.findMany({
      where: {
        job: { employerId: employer.id },
        OR: [
          { status: "PENDING", appliedAt: { gte: since } },
          { status: "WITHDRAWN", updatedAt: { gte: since } },
        ],
      },
      select: {
        id: true,
        status: true,
        appliedAt: true,
        updatedAt: true,
        worker: { select: { user: { select: { fullName: true } } } },
        job: { select: { id: true, title: true, startAt: true } },
      },
    }),
    prisma.attendance.findMany({
      where: {
        application: { job: { employerId: employer.id } },
        status: "CHECKED_OUT",
        verificationStatus: "PENDING",
      },
      select: {
        id: true,
        checkOutAt: true,
        updatedAt: true,
        worker: { select: { user: { select: { fullName: true } } } },
        application: { select: { job: { select: { id: true, title: true } } } },
      },
    }),
    prisma.review.findMany({
      where: { employerId: employer.id, direction: "WORKER_TO_EMPLOYER", isPublished: true, createdAt: { gte: since } },
      select: {
        id: true,
        rating: true,
        createdAt: true,
        application: { select: { job: { select: { title: true } } } },
      },
    }),
    prisma.application.findMany({
      where: {
        job: { employerId: employer.id },
        status: "ACCEPTED",
        cancelRequestStatus: "PENDING",
        cancelRequestedBy: "WORKER",
      },
      select: {
        id: true,
        cancelRequestedAt: true,
        cancelRequestReason: true,
        worker: { select: { user: { select: { fullName: true } } } },
        job: { select: { id: true, title: true } },
      },
    }),
  ]);

  const items: NotificationItem[] = [];

  for (const app of applications) {
    const name = app.worker.user.fullName;
    const withdrawn = app.status === "WITHDRAWN";
    items.push({
      id: `application:${app.id}:${app.status}`,
      kind: withdrawn ? "APPLICATION_WITHDRAWN" : "APPLICATION_RECEIVED",
      tone: withdrawn ? "neutral" : "pending",
      title: withdrawn ? `${name} withdrew from ${app.job.title}` : `${name} applied for ${app.job.title}`,
      body: withdrawn
        ? "Their seat is free again."
        : `Shift on ${when(app.job.startAt)}. Review their ComCard and passport, then accept or reject.`,
      at: (withdrawn ? app.updatedAt : app.appliedAt).toISOString(),
      href: `/employer/jobs/${app.job.id}`,
    });
  }

  for (const record of awaiting) {
    items.push({
      id: `verify:${record.id}`,
      kind: "ATTENDANCE_AWAITING_VERIFICATION",
      tone: "pending",
      title: `${record.worker.user.fullName} checked out of ${record.application.job.title}`,
      body: "Inspect the watermarked photos and verify or flag the attendance.",
      at: (record.checkOutAt ?? record.updatedAt).toISOString(),
      href: `/employer/jobs/${record.application.job.id}/attendance`,
    });
  }

  for (const review of reviews) {
    items.push({
      id: `review:${review.id}`,
      kind: "REVIEW_RECEIVED",
      tone: "info",
      title: `New ${review.rating}-star review from a worker`,
      body: `For ${review.application.job.title}.`,
      at: review.createdAt.toISOString(),
      href: "/reviews",
    });
  }

  for (const req of cancelRequests) {
    items.push({
      id: `cancel-req:${req.id}:${req.cancelRequestedAt?.toISOString() ?? ""}`,
      kind: "APPLICATION_WITHDRAWN",
      tone: "pending",
      title: `${req.worker.user.fullName} requested cancellation for ${req.job.title}`,
      body: `Reason: "${req.cancelRequestReason ?? ""}". Approve or decline.`,
      at: (req.cancelRequestedAt ?? now).toISOString(),
      href: `/employer/jobs/${req.job.id}`,
    });
  }

  return items;
}
