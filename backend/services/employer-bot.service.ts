import "server-only";
import { Prisma } from "@prisma/client";
import { AuthError, invalidateUserCacheById } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { getMytReferenceTimestamp } from "@/backend/services/capture.service";
import { extractExternalJobWithIlmu } from "@/backend/services/ilmu.service";
import { MALAYSIA_TIMEZONE } from "@/shared/constants";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import { resolvePayDisplay } from "@/shared/lib/pay-utils";
import { parseRequiredWorkersFromText } from "@/shared/lib/telegram-utils";
import {
  buildMytDateTime,
  type ExternalJobExtractionResult,
} from "@/shared/validations/capture";
import type {
  EmployerBotJobDto,
  EmployerBotTelegramDto,
  EmployerJobUpdateFields,
} from "@/shared/validations/employer-bot";

function getTomorrowMytDateString(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(tomorrow);
}

function formatMytDateInput(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatMytTimeInput(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function toEmployerBotJobDto(job: {
  id: string;
  title: string;
  description: string;
  venue: string;
  startAt: Date;
  endAt: Date;
  hourlyRate: Prisma.Decimal | null;
  totalPayment: Prisma.Decimal | null;
  currency: string;
  requiredWorkers: number;
  dressCode: string | null;
  instructions: string | null;
  status: "DRAFT" | "OPEN" | "CLOSED" | "CANCELLED";
  createdAt: Date;
  updatedAt: Date;
  applications?: Array<{
    id: string;
    worker: { user: { fullName: string } };
    attendance: { status: string } | null;
  }>;
}): EmployerBotJobDto {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    venue: job.venue,
    startAt: job.startAt.toISOString(),
    endAt: job.endAt.toISOString(),
    hourlyRate: job.hourlyRate ? Number(job.hourlyRate) : null,
    totalPayment: job.totalPayment ? Number(job.totalPayment) : null,
    currency: job.currency,
    requiredWorkers: job.requiredWorkers,
    dressCode: job.dressCode,
    instructions: job.instructions,
    status: job.status,
    confirmedWorkers: (job.applications ?? []).map((app) => ({
      applicationId: app.id,
      workerName: app.worker.user.fullName,
      attendanceStatus: app.attendance?.status ?? "NOT_STARTED",
    })),
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

async function getEmployerProfileOrThrow(userId: string) {
  const employer = await prisma.employerProfile.findUnique({
    where: { userId },
    select: { id: true, telegramChatId: true },
  });

  if (!employer) {
    throw new AuthError("FORBIDDEN", "Employer profile required.", 403);
  }

  return employer;
}

export async function getEmployerTelegramStatus(
  userId: string,
  preloadedProfile?: { id: string; telegramChatId: string | null } | null
): Promise<EmployerBotTelegramDto> {
  const employer = preloadedProfile ?? (await getEmployerProfileOrThrow(userId));
  const botUsername =
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "") ||
    null;

  const token = `emp_${employer.id}`;
  const deepLink = botUsername
    ? `https://t.me/${botUsername}?start=${token}`
    : null;

  return {
    connected: Boolean(employer.telegramChatId),
    botUsername,
    deepLink,
    linkCommand: `/start ${token}`,
  };
}

export async function unlinkEmployerTelegram(userId: string): Promise<{
  connected: false;
}> {
  const employer = await getEmployerProfileOrThrow(userId);
  await prisma.employerProfile.update({
    where: { id: employer.id },
    data: { telegramChatId: null },
  });
  invalidateUserCacheById(userId);
  return { connected: false };
}

export async function listEmployerBotJobs(
  userId: string,
  employerProfileId?: string
): Promise<EmployerBotJobDto[]> {
  const resolvedEmployerId =
    employerProfileId ?? (await getEmployerProfileOrThrow(userId)).id;
  const jobs = await prisma.job.findMany({
    where: { employerId: resolvedEmployerId },
    include: {
      applications: {
        where: { status: "ACCEPTED" },
        include: {
          worker: {
            include: { user: { select: { fullName: true } } },
          },
          attendance: { select: { status: true } },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return jobs.map(toEmployerBotJobDto);
}

export async function createEmployerDraftJobsFromText(
  employerProfileId: string,
  originalText: string
): Promise<{
  jobs: EmployerBotJobDto[];
  extraction: ExternalJobExtractionResult | null;
  summary: {
    title: string;
    dates: string[];
    startTime: string;
    endTime: string;
    venue: string;
    payLabel: string | null;
    requiredWorkers: number;
    defaultedDateTime: boolean;
  };
}> {
  const referenceNowMyt = getMytReferenceTimestamp();
  let extraction: ExternalJobExtractionResult | null = null;

  try {
    extraction = await extractExternalJobWithIlmu({
      originalText,
      referenceNowMyt,
    });
  } catch {
    extraction = null;
  }

  let dates = extraction ? expandExtractedJobDates(extraction) : [];
  let defaultedDateTime = false;

  if (dates.length === 0) {
    dates = [getTomorrowMytDateString()];
    defaultedDateTime = true;
  }

  let startTime = extraction?.startTime ?? "09:00";
  let endTime = extraction?.endTime ?? "17:00";
  if (!extraction?.startTime || !extraction?.endTime) {
    defaultedDateTime = true;
  }

  const testStart = buildMytDateTime(dates[0], startTime);
  const testEnd = buildMytDateTime(dates[0], endTime);
  if (
    Number.isNaN(testStart.getTime()) ||
    Number.isNaN(testEnd.getTime()) ||
    testEnd <= testStart
  ) {
    startTime = "09:00";
    endTime = "17:00";
    defaultedDateTime = true;
  }

  const title = extraction?.jobTitle?.trim() || "Part-Time Shift (Draft)";
  const venue = extraction?.venue?.trim() || "Venue TBD";
  const requiredWorkers = parseRequiredWorkersFromText(originalText);

  const payDisplay = extraction
    ? resolvePayDisplay({
        hourlyRate: extraction.hourlyRate,
        totalPayment: extraction.totalPayment,
        payUnit: extraction.payUnit,
        currency: extraction.currency,
        originalText,
        shiftDays: dates.length,
      })
    : null;

  const hourlyRate =
    payDisplay?.unit === "HOURLY"
      ? payDisplay.amount
      : extraction?.hourlyRate ?? null;
  const totalPayment =
    payDisplay && payDisplay.unit !== "HOURLY"
      ? payDisplay.amount
      : extraction?.totalPayment ?? null;

  const descriptionParts = [originalText.trim()];
  if (defaultedDateTime) {
    descriptionParts.push(
      "[⚠️ Date/time defaulted — please edit before publishing]"
    );
  }
  const description = descriptionParts.join("\n\n");

  const createdJobs: EmployerBotJobDto[] = [];
  for (const dateStr of dates) {
    const startAt = buildMytDateTime(dateStr, startTime);
    const endAt = buildMytDateTime(dateStr, endTime);

    const created = await prisma.job.create({
      data: {
        employerId: employerProfileId,
        title,
        description,
        venue,
        address: extraction?.address ?? null,
        startAt,
        endAt,
        hourlyRate:
          hourlyRate !== null ? new Prisma.Decimal(hourlyRate) : null,
        totalPayment:
          totalPayment !== null ? new Prisma.Decimal(totalPayment) : null,
        currency: extraction?.currency ?? "MYR",
        requiredWorkers,
        dressCode: extraction?.dressCode ?? null,
        instructions: extraction?.reportingInstructions ?? null,
        // CRITICAL: Always DRAFT until employer explicitly publishes
        status: "DRAFT",
      },
      include: {
        applications: {
          where: { status: "ACCEPTED" },
          include: {
            worker: { include: { user: { select: { fullName: true } } } },
            attendance: { select: { status: true } },
          },
        },
      },
    });

    createdJobs.push(toEmployerBotJobDto(created));
  }

  return {
    jobs: createdJobs,
    extraction,
    summary: {
      title,
      dates,
      startTime,
      endTime,
      venue,
      payLabel: payDisplay?.label ?? null,
      requiredWorkers,
      defaultedDateTime,
    },
  };
}

export async function createEmployerDraftsForUser(
  userId: string,
  originalText: string
) {
  const employer = await getEmployerProfileOrThrow(userId);
  return createEmployerDraftJobsFromText(employer.id, originalText);
}

export async function updateOrPublishEmployerJob(
  userId: string,
  jobId: string,
  action: "update" | "publish" | "cancel",
  fields?: EmployerJobUpdateFields
): Promise<EmployerBotJobDto> {
  const employer = await getEmployerProfileOrThrow(userId);
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }
  if (existing.employerId !== employer.id) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  const nextDate = fields?.jobDate ?? formatMytDateInput(existing.startAt);
  const nextStartTime = fields?.startTime ?? formatMytTimeInput(existing.startAt);
  const nextEndTime = fields?.endTime ?? formatMytTimeInput(existing.endAt);

  const nextStartAt = buildMytDateTime(nextDate, nextStartTime);
  const nextEndAt = buildMytDateTime(nextDate, nextEndTime);

  if (
    Number.isNaN(nextStartAt.getTime()) ||
    Number.isNaN(nextEndAt.getTime()) ||
    nextEndAt <= nextStartAt
  ) {
    throw new AuthError(
      "VALIDATION_ERROR",
      "End time must be after start time.",
      400
    );
  }

  const nextStatus =
    action === "publish"
      ? "OPEN"
      : action === "cancel"
        ? "CANCELLED"
        : existing.status;

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: {
      ...(fields?.title !== undefined ? { title: fields.title } : {}),
      ...(fields?.description !== undefined
        ? { description: fields.description }
        : {}),
      ...(fields?.venue !== undefined ? { venue: fields.venue } : {}),
      startAt: nextStartAt,
      endAt: nextEndAt,
      ...(fields?.requiredWorkers !== undefined
        ? { requiredWorkers: fields.requiredWorkers }
        : {}),
      ...(fields?.hourlyRate !== undefined
        ? {
            hourlyRate:
              fields.hourlyRate !== null
                ? new Prisma.Decimal(fields.hourlyRate)
                : null,
          }
        : {}),
      ...(fields?.totalPayment !== undefined
        ? {
            totalPayment:
              fields.totalPayment !== null
                ? new Prisma.Decimal(fields.totalPayment)
                : null,
          }
        : {}),
      ...(fields?.dressCode !== undefined
        ? { dressCode: fields.dressCode }
        : {}),
      ...(fields?.instructions !== undefined
        ? { instructions: fields.instructions }
        : {}),
      status: nextStatus,
    },
    include: {
      applications: {
        where: { status: "ACCEPTED" },
        include: {
          worker: { include: { user: { select: { fullName: true } } } },
          attendance: { select: { status: true } },
        },
      },
    },
  });

  return toEmployerBotJobDto(updated);
}

export async function deleteEmployerDraftJob(
  userId: string,
  jobId: string
): Promise<{ deletedId: string }> {
  const employer = await getEmployerProfileOrThrow(userId);
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      applications: { where: { status: "ACCEPTED" }, select: { id: true } },
    },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }
  if (existing.employerId !== employer.id) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  if (existing.status === "OPEN" && existing.applications.length > 0) {
    throw new AuthError(
      "CONFLICT",
      "Cannot delete an OPEN job with accepted workers. Cancel the job instead.",
      409
    );
  }

  await prisma.job.delete({ where: { id: jobId } });
  return { deletedId: jobId };
}

export async function listUpcomingRosterForEmployerProfile(
  employerProfileId: string
) {
  const jobs = await prisma.job.findMany({
    where: {
      employerId: employerProfileId,
      status: { in: ["OPEN", "DRAFT"] },
    },
    include: {
      applications: {
        where: { status: "ACCEPTED" },
        include: {
          worker: { include: { user: { select: { fullName: true } } } },
          attendance: { select: { status: true } },
        },
      },
    },
    orderBy: { startAt: "asc" },
    take: 10,
  });

  return jobs.map((job) => ({
    title: job.title,
    venue: job.venue,
    startAt: job.startAt,
    endAt: job.endAt,
    hourlyRate: job.hourlyRate ? Number(job.hourlyRate) : null,
    totalPayment: job.totalPayment ? Number(job.totalPayment) : null,
    currency: job.currency,
    status: job.status,
    confirmedWorkers: job.applications.map((app) => ({
      workerName: app.worker.user.fullName,
      attendanceStatus: app.attendance?.status ?? "NOT_STARTED",
    })),
  }));
}
