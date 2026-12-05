import "server-only";
import { AuthError } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  buildIcsContent,
  hasBufferGapWarning,
  hasTimeOverlap,
} from "@/shared/lib/calendar-math";
import type {
  CalendarConflictItem,
  CalendarEventDto,
  CalendarEventStatus,
  CalendarSummaryDto,
  ConflictCheckResultDto,
} from "@/shared/validations/calendar";

export { buildIcsContent, hasBufferGapWarning, hasTimeOverlap };

async function getWorkerProfileIdOrThrow(userId: string): Promise<string> {
  const worker = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  return worker.id;
}

export async function detectConflicts(
  workerId: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string,
  bufferMinutes = 60
): Promise<ConflictCheckResultDto> {
  const [acceptedApps, confirmedCaptures] = await Promise.all([
    prisma.application.findMany({
      where: {
        workerId,
        status: "ACCEPTED",
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            venue: true,
            startAt: true,
            endAt: true,
          },
        },
      },
    }),
    prisma.jobCapture.findMany({
      where: {
        workerId,
        commitmentStatus: "CONFIRMED",
        startAt: { not: null },
        endAt: { not: null },
      },
      select: {
        id: true,
        jobTitle: true,
        venue: true,
        startAt: true,
        endAt: true,
      },
    }),
  ]);

  const conflicts: CalendarConflictItem[] = [];
  const bufferWarnings: CalendarConflictItem[] = [];

  for (const app of acceptedApps) {
    if (excludeId && (app.id === excludeId || app.job.id === excludeId)) {
      continue;
    }

    const item: CalendarConflictItem = {
      id: app.id,
      title: app.job.title,
      source: "MARKETPLACE",
      startAt: app.job.startAt.toISOString(),
      endAt: app.job.endAt.toISOString(),
      venue: app.job.venue,
    };

    if (hasTimeOverlap(startAt, endAt, app.job.startAt, app.job.endAt)) {
      conflicts.push(item);
    } else if (
      hasBufferGapWarning(
        startAt,
        endAt,
        app.job.startAt,
        app.job.endAt,
        bufferMinutes
      )
    ) {
      bufferWarnings.push(item);
    }
  }

  for (const cap of confirmedCaptures) {
    if (!cap.startAt || !cap.endAt) continue;
    if (excludeId && cap.id === excludeId) continue;

    const item: CalendarConflictItem = {
      id: cap.id,
      title: cap.jobTitle ?? "External Shift",
      source: "EXTERNAL_CHAT",
      startAt: cap.startAt.toISOString(),
      endAt: cap.endAt.toISOString(),
      venue: cap.venue,
    };

    if (hasTimeOverlap(startAt, endAt, cap.startAt, cap.endAt)) {
      conflicts.push(item);
    } else if (
      hasBufferGapWarning(startAt, endAt, cap.startAt, cap.endAt, bufferMinutes)
    ) {
      bufferWarnings.push(item);
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
    bufferWarnings,
  };
}

export async function getUnifiedWorkerCalendar(
  userId: string,
  options?: {
    from?: Date;
    to?: Date;
    includePending?: boolean;
    workerProfileId?: string;
  }
): Promise<{
  events: CalendarEventDto[];
  summary: CalendarSummaryDto;
}> {
  const workerId =
    options?.workerProfileId ?? (await getWorkerProfileIdOrThrow(userId));
  const includePending = options?.includePending ?? true;

  const allowedCaptureStatuses = includePending
    ? (["CONFIRMED", "PENDING_CONFIRMATION", "CONFLICTED"] as const)
    : (["CONFIRMED", "CONFLICTED"] as const);

  const [acceptedApps, captures] = await Promise.all([
    prisma.application.findMany({
      where: {
        workerId,
        status: "ACCEPTED",
        ...(options?.from ? { job: { endAt: { gte: options.from } } } : {}),
        ...(options?.to ? { job: { startAt: { lte: options.to } } } : {}),
      },
      select: {
        id: true,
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
            employer: {
              select: { companyName: true },
            },
          },
        },
      },
    }),
    prisma.jobCapture.findMany({
      where: {
        workerId,
        commitmentStatus: { in: [...allowedCaptureStatuses] },
        startAt: { not: null },
        endAt: { not: null },
        ...(options?.from ? { endAt: { gte: options.from } } : {}),
        ...(options?.to ? { startAt: { lte: options.to } } : {}),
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
  ]);

  const events: CalendarEventDto[] = [];

  for (const app of acceptedApps) {
    events.push({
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

  for (const cap of captures) {
    if (!cap.startAt || !cap.endAt) continue;

    const status: CalendarEventStatus =
      cap.commitmentStatus === "CONFLICTED"
        ? "CONFLICTED"
        : cap.commitmentStatus === "PENDING_CONFIRMATION"
          ? "PENDING_CONFIRMATION"
          : "CONFIRMED";

    events.push({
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

  // Annotate overlapping events pairwise (never auto-cancelling either shift)
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];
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

  events.sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
  );

  const summary: CalendarSummaryDto = {
    total: events.length,
    confirmed: events.filter((e) => e.status === "CONFIRMED").length,
    pending: events.filter((e) => e.status === "PENDING_CONFIRMATION").length,
    conflicted: events.filter((e) => e.status === "CONFLICTED").length,
  };

  return { events, summary };
}

export async function exportWorkerCalendarIcs(userId: string): Promise<string> {
  const { events } = await getUnifiedWorkerCalendar(userId, {
    includePending: false,
  });

  return buildIcsContent(events);
}
